import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DataSource, In } from 'typeorm';
import { AuthUser } from '../../../common/decorators';
import { ACTIVE_STATUSES, Role } from '../../../common/enums';
import { Booking } from '../../bookings/entities/booking.entity';
import { MechanicsService } from '../../mechanics/services/mechanics.service';
import { RealtimeService } from '../services/realtime.service';

@WebSocketGateway({
  cors: { origin: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(','), credentials: true },
})
export class EventsGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(EventsGateway.name);

  constructor(
    private readonly realtime: RealtimeService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mechanics: MechanicsService,
    private readonly dataSource: DataSource,
  ) {}

  afterInit(server: Server) {
    this.realtime.attach(server);
  }

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token as string;
      const payload = await this.jwt.verifyAsync(token, { secret: this.config.get('jwt.accessSecret') });
      const user: AuthUser = { id: payload.sub, role: payload.role, email: payload.email };
      client.data.user = user;
      client.join([`user:${user.id}`, `role:${user.role}`]);
    } catch {
      client.emit('error', { message: 'Unauthorized' });
      client.disconnect(true);
    }
  }

  @SubscribeMessage('booking:join')
  async joinBooking(@ConnectedSocket() client: Socket, @MessageBody() body: { bookingId: string }) {
    const user: AuthUser = client.data.user;
    const booking = await this.dataSource
      .getRepository(Booking)
      .findOne({ where: { id: body?.bookingId }, relations: { garage: true } });
    if (!booking) return { ok: false };
    const allowed =
      user.role === Role.SUPER_ADMIN ||
      booking.customerId === user.id ||
      booking.mechanicId === user.id ||
      booking.garage?.ownerId === user.id;
    if (!allowed) return { ok: false };
    client.join(`booking:${booking.id}`);
    return { ok: true };
  }

  @SubscribeMessage('booking:leave')
  leaveBooking(@ConnectedSocket() client: Socket, @MessageBody() body: { bookingId: string }) {
    client.leave(`booking:${body?.bookingId}`);
    return { ok: true };
  }

  /** Mechanic app streams GPS here every few seconds while online. */
  @SubscribeMessage('mechanic:location')
  async mechanicLocation(@ConnectedSocket() client: Socket, @MessageBody() body: { lat: number; lng: number }) {
    const user: AuthUser = client.data.user;
    if (user?.role !== Role.MECHANIC || typeof body?.lat !== 'number' || typeof body?.lng !== 'number') {
      return { ok: false };
    }
    await this.mechanics.updateLocation(user.id, body.lat, body.lng);
    const payload = { mechanicId: user.id, lat: body.lat, lng: body.lng, at: new Date().toISOString() };

    const active = await this.dataSource
      .getRepository(Booking)
      .findOne({ where: { mechanicId: user.id, status: In(ACTIVE_STATUSES) }, relations: { garage: true } });
    if (active) {
      this.realtime.toBooking(active.id, 'mechanic:location', { ...payload, bookingId: active.id });
    }
    this.realtime.toRole(Role.SUPER_ADMIN, 'fleet:location', payload);
    const profile = await this.mechanics.getByUserId(user.id);
    if (profile.garage) this.realtime.toUser(profile.garage.ownerId, 'fleet:location', payload);
    return { ok: true };
  }
}
