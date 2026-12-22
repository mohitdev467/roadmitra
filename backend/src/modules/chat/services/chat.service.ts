import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuthUser } from '../../../common/decorators';
import { ACTIVE_STATUSES, BookingStatus, Role } from '../../../common/enums';
import { Booking } from '../../bookings/entities/booking.entity';
import { RealtimeService } from '../../realtime/services/realtime.service';
import { BookingMessage } from '../entities/booking-message.entity';

const CHAT_OPEN = [...ACTIVE_STATUSES, BookingStatus.COMPLETED];
/** Phone numbers / UPI handles in chat defeat masked contact, so they are hidden. */
const CONTACT_PATTERN = /(\+?91[\s-]?)?[6-9]\d{2}[\s-]?\d{3}[\s-]?\d{4}|[\w.-]+@(ok\w+|ybl|paytm|upi|ibl|axl)\b/gi;

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(BookingMessage) private readonly repo: Repository<BookingMessage>,
    private readonly dataSource: DataSource,
    private readonly realtime: RealtimeService,
  ) {}

  private async loadBooking(bookingId: string, actor: AuthUser) {
    const booking = await this.dataSource.getRepository(Booking).findOne({ where: { id: bookingId }, relations: { garage: true } });
    if (!booking) throw new NotFoundException('Booking not found');
    const isParty = booking.customerId === actor.id || booking.mechanicId === actor.id;
    const canRead = isParty || actor.role === Role.SUPER_ADMIN || booking.garage?.ownerId === actor.id;
    if (!canRead) throw new ForbiddenException();
    return { booking, isParty };
  }

  async list(bookingId: string, actor: AuthUser) {
    await this.loadBooking(bookingId, actor);
    return this.repo.find({
      where: { bookingId },
      relations: { sender: true },
      select: { id: true, body: true, senderId: true, senderRole: true, createdAt: true, sender: { id: true, name: true } },
      order: { createdAt: 'ASC' },
      take: 200,
    });
  }

  async send(bookingId: string, actor: AuthUser, body: string) {
    const { booking, isParty } = await this.loadBooking(bookingId, actor);
    if (!isParty) throw new ForbiddenException('Only the customer and assigned mechanic can chat');
    if (!CHAT_OPEN.includes(booking.status)) throw new BadRequestException('Chat is available only while the job is active');

    const clean = body.replace(CONTACT_PATTERN, '[hidden for your safety]');
    const saved = await this.repo.save(this.repo.create({ bookingId, senderId: actor.id, senderRole: actor.role, body: clean }));
    const message = await this.repo.findOne({ where: { id: saved.id }, relations: { sender: true } });
    const payload = {
      id: message.id,
      bookingId,
      body: message.body,
      senderId: message.senderId,
      senderRole: message.senderRole,
      createdAt: message.createdAt,
      sender: { id: message.sender.id, name: message.sender.name },
    };
    const otherParty = actor.id === booking.customerId ? booking.mechanicId : booking.customerId;
    this.realtime.toBooking(bookingId, 'chat:message', payload);
    if (otherParty) this.realtime.toUser(otherParty, 'chat:notify', { bookingId, from: payload.sender.name, preview: clean.slice(0, 80) });
    return payload;
  }
}
