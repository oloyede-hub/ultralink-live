import { Injectable, Logger } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway';

@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name);

  constructor(private readonly gateway: RealtimeGateway) {}

  initialized() {
    return Boolean(this.gateway.server);
  }

  /**
   * Emit an event to all active sockets belonging to a specific user.
   */
  emitToUser(userId: string, event: string, data: unknown) {
    const room = `user:${userId}`;
    this.logger.debug(`Emitting '${event}' to ${room}`);
    this.gateway.server?.to(room).emit(event, data);
  }

  /**
   * Emit an event to all members in a workspace room.
   */
  emitToWorkspace(workspaceId: string, event: string, data: unknown) {
    const room = `workspace:${workspaceId}`;
    this.logger.debug(`Emitting '${event}' to ${room}`);
    this.gateway.server?.to(room).emit(event, data);
  }

  /**
   * Emit an event to an arbitrary room (e.g., chat room, live session).
   */
  emitToRoom(room: string, event: string, data: unknown) {
    this.logger.debug(`Emitting '${event}' to room ${room}`);
    this.gateway.server?.to(room).emit(event, data);
  }
}
