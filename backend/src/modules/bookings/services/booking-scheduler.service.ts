import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BookingStatus, BookingType } from '../../../common/enums';
import { round2 } from '../../../common/utils/geo';
import { RealtimeService } from '../../realtime/services/realtime.service';
import { Booking } from '../entities/booking.entity';
import { BookingDispatchService } from './booking-dispatch.service';
import { BookingsService } from './bookings.service';

const TICK_MS = 15_000;
const DOORSTEP_WAVE_MS = 10 * 60 * 1000;
const DOORSTEP_CUTOFF_MS = 30 * 60 * 1000;
const RADIUS_GROWTH = 1.6;

/**
 * Auto-search loop: re-rings partners in waves, widens the radius when nobody accepts,
 * hands a "preferred mechanic" request to everyone if that mechanic ignores it, and
 * expires requests that nobody picked up (customer is never charged for those).
 *
 * Runs in-process. When the API is scaled to several instances, move this to a single worker / queue.
 */
@Injectable()
export class BookingSchedulerService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(BookingSchedulerService.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    @InjectRepository(Booking) private readonly repo: Repository<Booking>,
    private readonly bookings: BookingsService,
    private readonly dispatcher: BookingDispatchService,
    private readonly realtime: RealtimeService,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap() {
    this.timer = setInterval(() => void this.tick(), TICK_MS);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async tick() {
    if (this.running) return;
    this.running = true;
    try {
      const waveMs = this.config.get<number>('dispatch.waveSeconds') * 1000;
      const due = await this.repo
        .createQueryBuilder('b')
        .where('b.status = :s', { s: BookingStatus.SEARCHING })
        .andWhere('(b.lastDispatchAt IS NULL OR b.lastDispatchAt < :t)', { t: new Date(Date.now() - waveMs) })
        .orderBy('b.createdAt', 'ASC')
        .limit(100)
        .getMany();
      for (const booking of due) {
        await (booking.type === BookingType.DOORSTEP ? this.doorstepWave(booking) : this.emergencyWave(booking)).catch((err) =>
          this.logger.error(`Dispatch wave failed for ${booking.code}: ${(err as Error).message}`),
        );
      }
    } finally {
      this.running = false;
    }
  }

  private async emergencyWave(b: Booking) {
    const timeoutMs = this.config.get<number>('dispatch.searchTimeoutMinutes') * 60 * 1000;
    if (Date.now() - b.createdAt.getTime() > timeoutMs) {
      return this.bookings.systemCancel(b, 'No mechanic could accept in time. You have not been charged — please try again.');
    }
    const round = b.dispatchRound + 1;
    const releasePreferred = round >= 2 && !!b.preferredMechanicId;
    const radius = round >= 2 ? this.grow(b.searchRadiusKm) : b.searchRadiusKm;
    await this.advance(b, round, radius, releasePreferred);
  }

  private async doorstepWave(b: Booking) {
    if (b.scheduledAt.getTime() - Date.now() < DOORSTEP_CUTOFF_MS) {
      return this.bookings.systemCancel(b, 'No partner confirmed your slot. Please pick another time — you have not been charged.');
    }
    if (b.lastDispatchAt && Date.now() - b.lastDispatchAt.getTime() < DOORSTEP_WAVE_MS) return;
    await this.advance(b, b.dispatchRound + 1, this.grow(b.searchRadiusKm), !!b.preferredMechanicId);
  }

  private grow(radius: number) {
    const cap = this.config.get<number>('dispatch.highwayMaxRadiusKm') || 50;
    return Math.min(round2(radius * RADIUS_GROWTH), cap);
  }

  private async advance(b: Booking, round: number, radius: number, releasePreferred: boolean) {
    const set = {
      dispatchRound: round,
      searchRadiusKm: radius,
      lastDispatchAt: new Date(),
      ...(releasePreferred ? { preferredMechanicId: null } : {}),
    };
    const res = await this.repo.update({ id: b.id, status: BookingStatus.SEARCHING }, set);
    if (!res.affected) return;
    const notified = await this.dispatcher.notify({ ...b, ...set }, false);
    const cityMax = this.config.get<number>('dispatch.maxRadiusKm') || 20;
    this.realtime.toUser(b.customerId, 'booking:searching', {
      bookingId: b.id,
      round,
      radiusKm: radius,
      notified,
      highwayMode: radius > cityMax,
      preferredReleased: releasePreferred,
    });
  }
}
