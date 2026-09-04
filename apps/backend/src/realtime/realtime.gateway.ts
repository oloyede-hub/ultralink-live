import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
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

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  afterInit(server: Server) {
    this.server = server;
    this.logger.log('Realtime WebSocket Gateway initialized');
  }

  async handleConnection(client: Socket) {
    try {
      const handshakeAuth = client.handshake.auth as Record<string, unknown>;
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

      const socketData = client.data as {
        userId?: string;
        role?: JwtPayload['role'];
      };
      socketData.userId = payload.sub;
      socketData.role = payload.role;

      const userRoom = `user:${payload.sub}`;

      await client.join(userRoom);
      const memberships = await this.prisma.workspaceMember.findMany({
        where: { userId: payload.sub },
        select: { workspaceId: true },
      });
      await Promise.all(
        memberships.map(({ workspaceId }) =>
          client.join(`workspace:${workspaceId}`),
        ),
      );

      this.logger.log(
        `Socket connected: ${client.id} (User: ${payload.sub}) joined ${userRoom}`,
      );
    } catch {
      this.logger.warn(`Socket authentication failed for ${client.id}`);

      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const socketData = client.data as { userId?: string };
    this.logger.log(
      `Socket disconnected: ${client.id} (User: ${socketData.userId ?? 'unknown'})`,
    );
  }

  sendToUser(userId: string, event: string, data: unknown) {
    this.server.to(`user:${userId}`).emit(event, data);
  }
}
