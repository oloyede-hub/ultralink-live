import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import { PrismaService } from '../prisma/prisma.service';
import { LiveMediaAccessService } from './live-media-access.service';
import { LiveCameraService } from './live-camera.service';
import { liveKitRoom } from './livekit-room';
import { liveKitPublishSources } from './livekit-permissions';
export interface LiveKitMember {
  workspaceId: string;
  sessionId: string;
  userId: string;
  role: string;
  name: string;
  pairingId?: string;
}
@Injectable()
export class LiveKitService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LiveKitService.name);
  private timer?: ReturnType<typeof setInterval>;
  private checking = false;
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly access: LiveMediaAccessService,
    private readonly camera: LiveCameraService,
  ) {}
  configured() {
    return Boolean(
      this.config.get('LIVEKIT_URL') &&
      this.config.get('LIVEKIT_API_KEY') &&
      this.config.get('LIVEKIT_API_SECRET'),
    );
  }
  settings() {
    if (!this.configured())
      throw new ServiceUnavailableException(
        'LiveKit is not configured. Set LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET on the backend.',
      );
    const url = this.config.getOrThrow<string>('LIVEKIT_URL');
    const parsed = new URL(url);
    if (
      !['wss:', 'ws:'].includes(parsed.protocol) ||
      (this.config.get('NODE_ENV') === 'production' &&
        parsed.protocol !== 'wss:')
    )
      throw new ServiceUnavailableException(
        'Configure a secure LiveKit WebSocket URL.',
      );
    return {
      url,
      apiKey: this.config.getOrThrow<string>('LIVEKIT_API_KEY'),
      secret: this.config.getOrThrow<string>('LIVEKIT_API_SECRET'),
    };
  }
  private client() {
    const { url, apiKey, secret } = this.settings();
    return new RoomServiceClient(url.replace(/^ws/, 'http'), apiKey, secret, {
      requestTimeout: 8,
    });
  }
  async checkIntegration() {
    if (!this.configured()) return 'Not configured';
    await this.client().listRooms();
    return 'Reachable';
  }
  async grant(member: LiveKitMember) {
    const { url, apiKey, secret } = this.settings();
    const room = liveKitRoom(member.sessionId);
    const auxiliary = Boolean(member.pairingId);
    await this.client().createRoom({
      name: room,
      emptyTimeout: 300,
      departureTimeout: 30,
    });
    if (member.pairingId) await this.camera.authorize(member.pairingId);
    else
      await this.access.authorize(
        member.workspaceId,
        member.sessionId,
        member.userId,
      );
    const token = new AccessToken(apiKey, secret, {
      identity: member.userId,
      name: member.name,
      ttl: 60,
      metadata: JSON.stringify({ role: member.role }),
    });
    const sources = liveKitPublishSources(member.role, auxiliary);
    token.addGrant({
      room,
      roomJoin: true,
      canPublish: sources.length > 0,
      ...(sources.length ? { canPublishSources: sources } : {}),
      canSubscribe: !auxiliary,
      canPublishData: false,
      canUpdateOwnMetadata: false,
    });
    await this.prisma.liveSession.update({
      where: { id: member.sessionId },
      data: { provider: 'LIVEKIT', roomId: room },
    });
    return {
      serverUrl: url,
      token: await token.toJwt(),
      roomName: room,
      identity: member.userId,
      provider: 'LIVEKIT' as const,
    };
  }
  onModuleInit() {
    this.timer = setInterval(() => void this.reconcile(), 10000);
    this.timer.unref();
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }
  async remove(workspaceId: string, sessionId: string, identity: string) {
    if (!this.configured()) return;
    const session = await this.prisma.liveSession.findFirst({
      where: { id: sessionId, clinicalCase: { workspaceId } },
      select: { id: true },
    });
    if (!session) return;
    try {
      await this.client().removeParticipant(liveKitRoom(sessionId), identity);
    } catch {
      this.logger.warn(
        'LiveKit participant removal will be retried by access reconciliation.',
      );
    }
  }
  async end(workspaceId: string, sessionId: string) {
    if (!this.configured()) return;
    const session = await this.prisma.liveSession.findFirst({
      where: { id: sessionId, clinicalCase: { workspaceId } },
      select: { id: true },
    });
    if (!session) return;
    try {
      await this.client().deleteRoom(liveKitRoom(sessionId));
    } catch {
      this.logger.warn(
        'LiveKit room deletion will be retried by access reconciliation.',
      );
    }
  }
  async reconcile() {
    if (!this.configured() || this.checking) return;
    this.checking = true;
    try {
      const client = this.client();
      for (const room of await client.listRooms()) {
        const match = /^ultralink-session-([A-Za-z0-9_-]+)$/.exec(room.name);
        if (!match) continue;
        const sessionId = match[1];
        if (!isUUID(sessionId)) continue;
        const session = await this.prisma.liveSession.findFirst({
          where: { id: sessionId },
          include: {
            clinicalCase: { select: { status: true, workspaceId: true } },
          },
        });
        // A shared Cloud project can contain rooms from another deployment.
        if (!session) continue;
        if (
          session.status === 'ENDED' ||
          ['COMPLETED', 'CANCELLED'].includes(session.clinicalCase.status)
        ) {
          await client.deleteRoom(room.name);
          continue;
        }
        for (const participant of await client.listParticipants(room.name)) {
          try {
            if (!session?.clinicalCase.workspaceId)
              throw Error('Missing workspace context.');
            if (participant.identity.startsWith('camera:')) {
              const camera = await this.camera.authorize(
                participant.identity.slice(7),
              );
              if (
                camera.workspaceId !== session.clinicalCase.workspaceId ||
                camera.sessionId !== sessionId
              )
                throw Error('Camera session mismatch.');
            } else
              await this.access.authorize(
                session.clinicalCase.workspaceId,
                sessionId,
                participant.identity,
              );
          } catch {
            await client.removeParticipant(room.name, participant.identity);
          }
        }
      }
    } catch {
      this.logger.warn(
        'Unable to reconcile LiveKit access; retrying in ten seconds.',
      );
    } finally {
      this.checking = false;
    }
  }
}
