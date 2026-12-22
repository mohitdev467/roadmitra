import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';
import { Role } from '../../../common/enums';

/**
 * Thin emitter used by domain services. Keeps business modules decoupled from the socket gateway,
 * so the realtime layer can later move to a dedicated service (with the socket.io Redis adapter).
 */
@Injectable()
export class RealtimeService {
  private server: Server | null = null;

  attach(server: Server) {
    this.server = server;
  }

  toUser(userId: string, event: string, payload: unknown) {
    this.server?.to(`user:${userId}`).emit(event, payload);
  }

  toUsers(userIds: string[], event: string, payload: unknown) {
    if (!userIds.length) return;
    this.server?.to(userIds.map((id) => `user:${id}`)).emit(event, payload);
  }

  toBooking(bookingId: string, event: string, payload: unknown) {
    this.server?.to(`booking:${bookingId}`).emit(event, payload);
  }

  toRole(role: Role, event: string, payload: unknown) {
    this.server?.to(`role:${role}`).emit(event, payload);
  }
}
