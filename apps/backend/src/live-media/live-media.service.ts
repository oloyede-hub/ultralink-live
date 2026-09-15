import { LiveKitService } from './livekit.service';
import { annotations, Annotation, Point } from './live-annotations';
import { LiveCameraService } from './live-camera.service';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { isUUID } from 'class-validator';
import { LiveMediaAccessService } from './live-media-access.service';
interface MediaMember {
  pairingId?: string;
  sessionId: string;
  workspaceId: string;
  userId: string;
  role: string;
  name: string;
  sources?: string[];
}
interface MediaData {
  camera?: MediaMember;
  userId?: string;
  media?: MediaMember;
  rates?: Record<string, { at: number; count: number }>;
}
@Injectable()
export class LiveMediaService implements OnModuleDestroy {
  private overlays = new Map<string, { items: Annotation[]; at: number }>();
  private server?: Server;
  private timer?: ReturnType<typeof setInterval>;
  constructor(
    private readonly access: LiveMediaAccessService,
    private readonly camera: LiveCameraService,
    private readonly livekit: LiveKitService,
  ) {}
  private authorize(media: MediaMember) {
    return media.pairingId
      ? this.camera.authorize(media.pairingId)
      : this.access.authorize(media.workspaceId, media.sessionId, media.userId);
  }
  initialize(server: Server) {
    this.server = server;
    this.timer = setInterval(() => void this.revalidate(), 10000);
    this.timer.unref();
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }
  private async revalidate() {
    if (!this.server) return;
    for (const [id, state] of this.overlays)
      if (Date.now() - state.at > 2 * 3600000) this.overlays.delete(id);
    for (const client of this.server.sockets.sockets.values()) {
      const media = (client.data as MediaData).media;
      if (!media) continue;
      try {
        await this.authorize(media);
      } catch {
        this.leave(client);
        client.emit('live-media:revoked', {
          message: 'Session access ended. Rejoin from the clinical case.',
        });
      }
    }
  }
  private rate(client: Socket, key: string, limit: number) {
    const data = client.data as MediaData;
    data.rates ||= {};
    const slot = data.rates[key];
    if (!slot || Date.now() - slot.at > 1000) {
      data.rates[key] = { at: Date.now(), count: 1 };
      return true;
    }
    return ++slot.count <= limit;
  }
  async join(
    client: Socket,
    payload: {
      workspaceId?: string;
      sessionId?: string;
      controlsOnly?: boolean;
    },
  ) {
    try {
      const principal = client.data as MediaData;
      const camera = principal.camera?.pairingId
        ? await this.camera.authorize(principal.camera.pairingId)
        : undefined;
      const userId = camera?.userId || principal.userId;
      if (
        !userId ||
        !isUUID(payload?.workspaceId) ||
        !isUUID(payload?.sessionId)
      )
        throw Error('Invalid session.');
      const workspaceId = payload.workspaceId!,
        sessionId = payload.sessionId!;
      if (
        camera &&
        (camera.sessionId !== sessionId || camera.workspaceId !== workspaceId)
      )
        throw Error('Camera is bound to another session.');
      const participant = camera
        ? null
        : await this.access.authorize(workspaceId, sessionId, userId);
      this.leave(client);
      const media: MediaMember = {
        workspaceId,
        sessionId,
        userId,
        role: camera?.role || participant!.role,
        pairingId: camera?.pairingId,
        name:
          camera?.name ||
          participant!.member.user.firstName +
            ' ' +
            participant!.member.user.lastName,
      };
      const config =
        camera || !payload.controlsOnly ? await this.livekit.grant(media) : {};
      (client.data as MediaData).media = media;
      if (!camera) {
        await client.join('live-controls:' + sessionId);
        client.emit('live-media:annotations', {
          items: this.overlays.get(sessionId)?.items || [],
        });
        await this.access.event(
          workspaceId,
          sessionId,
          userId,
          'MEDIA_CONNECTED',
        );
      }
      return { ok: true, ...config };
    } catch (error) {
      return {
        ok: false,
        message:
          error instanceof Error ? error.message : 'Unable to join media.',
      };
    }
  }
  async control(
    client: Socket,
    payload: { kind?: string; point?: Point; annotation?: unknown },
  ) {
    try {
      const media = (client.data as MediaData).media;
      if (!media || media.pairingId || !this.rate(client, 'control', 25))
        throw Error('Control unavailable.');
      if (payload.kind === 'sync') {
        client.emit('live-media:annotations', {
          items: this.overlays.get(media.sessionId)?.items || [],
        });
        return { ok: true };
      }
      if (media.role !== 'EXPERT')
        throw Error('Only an invited expert can annotate.');
      if (payload.kind === 'pointer') {
        const p = payload.point;
        if (
          !p ||
          !Number.isFinite(p.x) ||
          !Number.isFinite(p.y) ||
          p.x < 0 ||
          p.x > 1 ||
          p.y < 0 ||
          p.y > 1
        )
          throw Error('Invalid pointer.');
        client
          .to('live-controls:' + media.sessionId)
          .emit('live-media:pointer', {
            userId: media.userId,
            point: p,
            at: Date.now(),
          });
        return { ok: true };
      }
      await this.authorize(media);
      const state = this.overlays.get(media.sessionId) || {
        items: [],
        at: Date.now(),
      };
      if (payload.kind === 'add') {
        const [item] = annotations([payload.annotation]);
        if (state.items.length >= 100)
          throw Error('Clear annotations before adding more.');
        state.items.push({ ...item, authorId: media.userId });
      } else if (payload.kind === 'undo') {
        const index = state.items
          .map((item) => item.authorId)
          .lastIndexOf(media.userId);
        if (index >= 0) state.items.splice(index, 1);
      } else if (payload.kind === 'clear')
        state.items = state.items.filter(
          (item) => item.authorId !== media.userId,
        );
      else throw Error('Unknown annotation command.');
      state.at = Date.now();
      this.overlays.set(media.sessionId, state);
      this.server!.to('live-controls:' + media.sessionId).emit(
        'live-media:annotations',
        { items: state.items },
      );
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : 'Annotation failed.',
      };
    }
  }
  leave(client: Socket) {
    const data = client.data as MediaData;
    if (!data.media) return { ok: true };
    void client.leave('live-controls:' + data.media.sessionId);
    delete data.media;
    return { ok: true };
  }
}
