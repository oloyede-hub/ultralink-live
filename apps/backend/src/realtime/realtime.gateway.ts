import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
} from '@nestjs/websockets';
import { LiveCameraService } from '../live-media/live-camera.service';
import { LiveMediaService } from '../live-media/live-media.service';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { SessionsService } from '../sessions/sessions.service';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../auth/types/jwt-payload.type';
import { PrismaService } from '../prisma/prisma.service';

@WebSocketGateway({
  cors: {
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allowed?: boolean) => void,
    ) => {
      const allowedOrigins = [
        'http://localhost:3000',
        process.env.FRONTEND_URL,
      ].filter((value): value is string => Boolean(value));

      callback(null, !origin || allowedOrigins.includes(origin));
    },
    credentials: true,
  },
})
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);
  private unsubscribeRevocations?: () => void;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly media: LiveMediaService,
    private readonly camera: LiveCameraService,
    private readonly sessions: SessionsService,
  ) {}

  afterInit(server: Server) {
    this.server = server;
    this.media.initialize(server);
    this.unsubscribeRevocations = this.sessions.onRevoked((event) => {
      if (event.sessionId)
        server.in(`session:${event.sessionId}`).disconnectSockets(true);
      else if (event.userId) {
        const sockets = server.in(`user:${event.userId}`);
        if (event.exceptSessionId)
          sockets
            .except(`session:${event.exceptSessionId}`)
            .disconnectSockets(true);
        else sockets.disconnectSockets(true);
      }
    });
    this.logger.log('Realtime WebSocket Gateway initialized');
  }

  onModuleDestroy() {
    this.unsubscribeRevocations?.();
  }

  async handleConnection(client: Socket) {
    const ready = this.authenticate(client);
    (client.data as { authReady?: Promise<void> }).authReady = ready;
    await ready;
  }

  private async authenticate(client: Socket) {
    try {
      const handshakeAuth = client.handshake.auth as Record<string, unknown>;
      if (typeof handshakeAuth.cameraToken === 'string') {
        const camera = await this.camera.credential(handshakeAuth.cameraToken);
        (client.data as { camera?: typeof camera }).camera = camera;
        return;
      }
      const authToken = handshakeAuth.token;
      const headerToken = client.handshake.headers?.authorization;
      const rawToken =
        typeof authToken === 'string'
          ? authToken
          : typeof headerToken === 'string'
            ? headerToken
            : undefined;

      if (!rawToken) {
        this.logger.warn('Connection rejected: No token provided');
        client.disconnect();
        return;
      }

      const token = rawToken.startsWith('Bearer ')
        ? rawToken.slice(7).trim()
        : rawToken.trim();

      const secret = this.configService.getOrThrow<string>('JWT_SECRET');

      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret,
      });
      const session = await this.sessions.findActiveById(payload.sid);
      if (
        !session ||
        session.userId !== payload.sub ||
        session.expiresAt <= new Date() ||
        session.user.deletedAt
      )
        throw new UnauthorizedException();

      const socketData = client.data as {
        userId?: string;
        role?: JwtPayload['role'];
      };
      socketData.userId = payload.sub;
      socketData.role = session.user.role;

      const userRoom = `user:${payload.sub}`;

      await client.join(userRoom);
      await client.join(`session:${payload.sid}`);
      const memberships = await this.prisma.workspaceMember.findMany({
        where: { userId: payload.sub },
        select: { workspaceId: true },
      });
      await Promise.all(
        memberships.map(async ({ workspaceId }) =>
          client.join(`workspace:${workspaceId}`),
        ),
      );

      await this.heartbeat(client);
      this.logger.log(
        `Socket connected: ${client.id} (User: ${payload.sub}) joined ${userRoom}`,
      );
    } catch {
      this.logger.warn(`Socket authentication failed for ${client.id}`);

      client.disconnect();
    }
  }

  @SubscribeMessage('presence:heartbeat')
  async heartbeat(client: Socket) {
    const userId = (client.data as { userId?: string }).userId;
    if (!userId) return;
    const members = await this.prisma.workspaceMember.findMany({
      where: { userId },
      select: { id: true, workspaceId: true },
    });
    await Promise.all(
      members.map(async (member) => {
        await this.prisma.presence.upsert({
          where: { memberId: member.id },
          create: { memberId: member.id, status: 'ONLINE' },
          update: {},
        });
        await this.prisma.presence.updateMany({
          where: { memberId: member.id, currentLiveSessionId: null },
          data: { status: 'ONLINE', lastSeenAt: new Date() },
        });
        await this.prisma.presence.updateMany({
          where: { memberId: member.id, currentLiveSessionId: { not: null } },
          data: { status: 'BUSY', lastSeenAt: new Date() },
        });
        this.server
          ?.to('workspace:' + member.workspaceId)
          .emit('presence:updated', { workspaceId: member.workspaceId });
      }),
    );
  }

  async handleDisconnect(client: Socket) {
    this.media.leave(client);
    const userId = (client.data as { userId?: string }).userId;
    if (!userId) return;
    try {
      const remaining = await this.server.in('user:' + userId).fetchSockets();
      if (!remaining.length) {
        await this.prisma.presence.updateMany({
          where: { member: { userId } },
          data: { status: 'OFFLINE', lastSeenAt: new Date() },
        });
      }
    } catch {
      this.logger.warn('Unable to update disconnected user presence.');
    }
  }

  @SubscribeMessage('live-media:join')
  async mediaJoin(
    client: Socket,
    payload: Parameters<LiveMediaService['join']>[1],
  ) {
    await (client.data as { authReady?: Promise<void> }).authReady;
    return this.media.join(client, payload);
  }
  @SubscribeMessage('live-media:control')
  mediaControl(
    client: Socket,
    payload: Parameters<LiveMediaService['control']>[1],
  ) {
    return this.media.control(client, payload);
  }
  @SubscribeMessage('live-media:leave')
  mediaLeave(client: Socket) {
    return this.media.leave(client);
  }

  sendToUser(userId: string, event: string, data: unknown) {
    this.server.to(`user:${userId}`).emit(event, data);
  }
}
