import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, MoreThan, Repository } from 'typeorm';
import { AuthUser } from '../../../common/decorators';
import { paginate } from '../../../common/dto/pagination.dto';
import { ACTIVE_STATUSES, BookingStatus, Role, SosStatus } from '../../../common/enums';
import { Booking } from '../../bookings/entities/booking.entity';
import { MailService } from '../../mail/services/mail.service';
import { RealtimeService } from '../../realtime/services/realtime.service';
import { User } from '../../users/entities/user.entity';
import { ListSosQueryDto, RaiseSosDto } from '../dto/safety.dto';
import { SosAlert } from '../entities/sos-alert.entity';

const SOS_ALLOWED = [BookingStatus.SEARCHING, ...ACTIVE_STATUSES, BookingStatus.COMPLETED];

@Injectable()
export class SafetyService {
  constructor(
    @InjectRepository(SosAlert) private readonly repo: Repository<SosAlert>,
    private readonly dataSource: DataSource,
    private readonly realtime: RealtimeService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  async raise(actor: AuthUser, dto: RaiseSosDto) {
    const booking = await this.dataSource.getRepository(Booking).findOne({ where: { id: dto.bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerId !== actor.id && booking.mechanicId !== actor.id) throw new ForbiddenException();
    if (!SOS_ALLOWED.includes(booking.status)) throw new BadRequestException('SOS is available only during an active booking');

    // One open alert per person per booking; repeated presses within 2 minutes reuse it.
    const recent = await this.repo.findOne({
      where: { bookingId: booking.id, raisedById: actor.id, status: SosStatus.OPEN, createdAt: MoreThan(new Date(Date.now() - 2 * 60 * 1000)) },
    });
    if (recent) return { ...recent, duplicate: true };

    const alert = await this.repo.save(
      this.repo.create({
        bookingId: booking.id,
        raisedById: actor.id,
        latitude: dto.lat ?? booking.latitude,
        longitude: dto.lng ?? booking.longitude,
        note: dto.note || null,
      }),
    );
    const user = await this.dataSource.getRepository(User).findOne({ where: { id: actor.id } });
    const payload = {
      id: alert.id,
      bookingId: booking.id,
      bookingCode: booking.code,
      raisedBy: user.name,
      role: actor.role,
      lat: alert.latitude,
      lng: alert.longitude,
      note: alert.note,
      at: alert.createdAt,
    };
    this.realtime.toRole(Role.SUPER_ADMIN, 'sos:new', payload);
    this.realtime.toBooking(booking.id, 'sos:raised', { bookingId: booking.id, by: actor.role });

    const admins = await this.dataSource.getRepository(User).find({ where: { role: Role.SUPER_ADMIN, isActive: true }, select: { email: true } });
    const mapUrl = alert.latitude !== null ? `https://www.google.com/maps?q=${alert.latitude},${alert.longitude}` : null;
    await Promise.all(
      admins.map((a) =>
        this.mail.sendSosAlert(a.email, {
          bookingCode: booking.code,
          raisedBy: user.name,
          role: actor.role,
          note: alert.note,
          mapUrl,
          adminUrl: `${this.config.get('frontendUrl')}/admin/sos`,
        }),
      ),
    );
    return { ...alert, duplicate: false, emergencyNumbers: { police: '112', ambulance: '108', women: '1091' } };
  }

  async list(q: ListSosQueryDto) {
    const qb = this.repo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.booking', 'b')
      .leftJoin('s.raisedBy', 'u')
      .addSelect(['u.id', 'u.name', 'u.phone', 'u.role', 'u.emergencyContactName', 'u.emergencyContactPhone'])
      .orderBy('s.status', 'ASC')
      .addOrderBy('s.createdAt', 'DESC');
    if (q.status) qb.andWhere('s.status = :st', { st: q.status });
    const [items, total] = await qb.skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    return paginate(items, total, q);
  }

  async resolve(id: string, resolutionNote: string) {
    const res = await this.repo.update({ id, status: SosStatus.OPEN }, { status: SosStatus.RESOLVED, resolvedAt: new Date(), resolutionNote });
    if (!res.affected) throw new NotFoundException('Open SOS alert not found');
    const alert = await this.repo.findOne({ where: { id } });
    this.realtime.toRole(Role.SUPER_ADMIN, 'sos:resolved', { id });
    this.realtime.toUser(alert.raisedById, 'sos:resolved', { id, bookingId: alert.bookingId, note: resolutionNote });
    return alert;
  }

  openCount() {
    return this.repo.count({ where: { status: SosStatus.OPEN } });
  }
}
