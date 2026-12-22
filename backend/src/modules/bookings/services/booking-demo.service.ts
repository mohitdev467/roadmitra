import { BadRequestException, ForbiddenException, Injectable, NotFoundException, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, In } from 'typeorm';
import { ACTIVE_STATUSES, BookingStatus, BookingType, KycStatus, QuoteItemKind, Role, ServiceCategory } from '../../../common/enums';
import { CatalogService } from '../../catalog/services/catalog.service';
import { MechanicProfile } from '../../mechanics/entities/mechanic-profile.entity';
import { MechanicsService } from '../../mechanics/services/mechanics.service';
import { PricingService } from '../../pricing/services/pricing.service';
import { RealtimeService } from '../../realtime/services/realtime.service';
import { WalletService } from '../../wallet/services/wallet.service';
import { QuoteItemDto } from '../dto/bookings.dto';
import { Booking } from '../entities/booking.entity';
import { BookingsService } from './bookings.service';

const DEMO_MECHANIC_EMAIL = 'mechanic@roadmitra.in';
const START_OFFSET_DEG = 0.012;
const DRIVE_STEPS = 12;
const DRIVE_INTERVAL_MS = 2500;

/**
 * Demo autopilot for the mechanic side of a booking, so a single tester can walk the whole
 * customer journey. Every step goes through the real BookingsService rules (pricing, OTP,
 * wallet, realtime), only the mechanic's clicks are simulated.
 */
@Injectable()
export class BookingDemoService implements OnModuleDestroy {
  private readonly drives = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly bookings: BookingsService,
    private readonly mechanics: MechanicsService,
    private readonly catalog: CatalogService,
    private readonly pricing: PricingService,
    private readonly wallet: WalletService,
    private readonly realtime: RealtimeService,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  onModuleDestroy() {
    this.drives.forEach((t) => clearInterval(t));
  }

  async advance(bookingId: string, customerId: string) {
    if (!this.config.get<boolean>('demoMode')) throw new NotFoundException();
    const booking = await this.dataSource
      .getRepository(Booking)
      .createQueryBuilder('b')
      .addSelect('b.otp')
      .leftJoinAndSelect('b.serviceItem', 's')
      .where('b.id = :id', { id: bookingId })
      .getOne();
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerId !== customerId) throw new ForbiddenException();

    switch (booking.status) {
      case BookingStatus.SEARCHING: {
        const mechanic = await this.pickMechanic(booking);
        await this.placeNear(mechanic, booking);
        await this.bookings.accept(booking.id, mechanic.userId, 'Accepted by demo mechanic');
        this.startDrive(booking, mechanic.userId);
        return { step: 'accepted', message: `${mechanic.user.name} accepted your request and is on the way.` };
      }
      case BookingStatus.ACCEPTED:
        this.stopDrive(booking.id);
        await this.moveTo(booking.mechanicId, booking, booking.latitude, booking.longitude);
        await this.bookings.arrive(booking.id, booking.mechanicId, booking.otp);
        return { step: 'arrived', message: 'Mechanic reached you and verified the OTP.' };
      case BookingStatus.ARRIVED:
        await this.bookings.quote(booking.id, booking.mechanicId, await this.demoQuote(booking));
        return { step: 'quoted', message: 'Mechanic shared a digital estimate. Approve or decline it.' };
      case BookingStatus.IN_PROGRESS:
        await this.bookings.complete(booking.id, booking.mechanicId);
        return { step: 'completed', message: 'Work completed. Pay the bill to finish.' };
      case BookingStatus.QUOTED:
        throw new BadRequestException('Your turn: approve or decline the estimate.');
      case BookingStatus.COMPLETED:
        throw new BadRequestException('Your turn: pay the bill to finish the booking.');
      default:
        throw new BadRequestException('Nothing left to simulate for this booking.');
    }
  }

  private async pickMechanic(booking: Booking) {
    const night = this.pricing.isNight();
    const busy = await this.dataSource
      .getRepository(Booking)
      .find({ select: { mechanicId: true }, where: { status: In(ACTIVE_STATUSES) } });
    const busyIds = new Set(busy.map((b) => b.mechanicId));

    const candidates = (
      await this.dataSource.getRepository(MechanicProfile).find({
        where: { kycStatus: KycStatus.APPROVED },
        relations: { user: true, garage: true },
      })
    ).filter(
      (m) =>
        m.user?.isActive &&
        m.user.role === Role.MECHANIC &&
        m.vehicleTypes.includes(booking.vehicleType) &&
        !busyIds.has(m.userId) &&
        !this.wallet.isBlocked(this.mechanics.settlementBalance(m)),
    );
    const rank = (m: MechanicProfile) => (m.user.email === DEMO_MECHANIC_EMAIL ? 0 : 1) + (night && !m.policeVerified ? 2 : 0);
    const mechanic = candidates.sort((a, b) => rank(a) - rank(b))[0];
    if (!mechanic) {
      throw new BadRequestException(`No free demo mechanic services ${booking.vehicleType}. Approve a mechanic's KYC from the admin panel first.`);
    }
    if (night && !mechanic.policeVerified) {
      await this.dataSource.getRepository(MechanicProfile).update(mechanic.id, { policeVerified: true });
    }
    return mechanic;
  }

  private async placeNear(mechanic: MechanicProfile, booking: Booking) {
    await this.dataSource.getRepository(MechanicProfile).update(mechanic.id, {
      isOnline: true,
      isAvailable: true,
      latitude: booking.latitude + START_OFFSET_DEG,
      longitude: booking.longitude + START_OFFSET_DEG * 0.6,
      lastLocationAt: new Date(),
    });
  }

  /** Streams a straight-line approach so the live map shows the mechanic moving. */
  private startDrive(booking: Booking, mechanicId: string) {
    this.stopDrive(booking.id);
    const startLat = booking.latitude + START_OFFSET_DEG;
    const startLng = booking.longitude + START_OFFSET_DEG * 0.6;
    let step = 0;
    const timer = setInterval(async () => {
      step += 1;
      const f = Math.min(step / DRIVE_STEPS, 0.97);
      try {
        const current = await this.dataSource.getRepository(Booking).findOne({ where: { id: booking.id }, select: { id: true, status: true } });
        if (current?.status !== BookingStatus.ACCEPTED || step > DRIVE_STEPS) return this.stopDrive(booking.id);
        await this.moveTo(mechanicId, booking, startLat + (booking.latitude - startLat) * f, startLng + (booking.longitude - startLng) * f);
      } catch {
        this.stopDrive(booking.id);
      }
    }, DRIVE_INTERVAL_MS);
    this.drives.set(booking.id, timer);
  }

  private stopDrive(bookingId: string) {
    const timer = this.drives.get(bookingId);
    if (timer) clearInterval(timer);
    this.drives.delete(bookingId);
  }

  private async moveTo(mechanicId: string, booking: Booking, lat: number, lng: number) {
    await this.mechanics.updateLocation(mechanicId, lat, lng);
    const payload = { mechanicId, lat, lng, at: new Date().toISOString() };
    this.realtime.toBooking(booking.id, 'mechanic:location', { ...payload, bookingId: booking.id });
    this.realtime.toRole(Role.SUPER_ADMIN, 'fleet:location', payload);
  }

  private async demoQuote(booking: Booking): Promise<QuoteItemDto[]> {
    if (booking.type === BookingType.DOORSTEP && booking.serviceItem) {
      return [{ title: booking.serviceItem.name, amount: booking.serviceItem.basePrice, kind: QuoteItemKind.LABOUR, serviceItemId: booking.serviceItem.id }];
    }
    const service =
      booking.serviceItem ??
      (await this.catalog.list({ vehicleType: booking.vehicleType, category: ServiceCategory.EMERGENCY } as never))[0];
    const labour: QuoteItemDto = service
      ? { title: service.name, amount: service.basePrice, kind: QuoteItemKind.LABOUR, serviceItemId: service.id }
      : { title: 'Inspection & repair labour', amount: 200, kind: QuoteItemKind.LABOUR };
    return [labour, { title: 'Small spare part', amount: 150, kind: QuoteItemKind.PART }];
  }
}
