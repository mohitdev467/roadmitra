import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, randomInt } from 'crypto';
import { DataSource, EntityManager, In, MoreThan, Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { AuthUser } from '../../../common/decorators';
import { paginate } from '../../../common/dto/pagination.dto';
import {
  ACTIVE_STATUSES,
  BookingStatus,
  BookingType,
  KycStatus,
  PaymentMethod,
  QuoteItemKind,
  Role,
  ServiceCategory,
} from '../../../common/enums';
import { boundingBox, haversineKm, haversineSql, round2 } from '../../../common/utils/geo';
import { normalizeVehicleNumber } from '../../../common/validation';
import { CatalogService } from '../../catalog/services/catalog.service';
import { GaragesService } from '../../garages/services/garages.service';
import { MechanicsService } from '../../mechanics/services/mechanics.service';
import { MembershipsService } from '../../memberships/services/memberships.service';
import { PricingService } from '../../pricing/services/pricing.service';
import { RealtimeService } from '../../realtime/services/realtime.service';
import { User } from '../../users/entities/user.entity';
import { WalletService } from '../../wallet/services/wallet.service';
import { CreateBookingDto, ListBookingsQueryDto, QuoteItemDto } from '../dto/bookings.dto';
import { Booking, QuoteItem } from '../entities/booking.entity';
import { BookingDispatchService } from './booking-dispatch.service';

const CUSTOMER_OPEN_STATUSES = [BookingStatus.SEARCHING, ...ACTIVE_STATUSES, BookingStatus.COMPLETED];
const SHAREABLE_STATUSES = [BookingStatus.SEARCHING, ...ACTIVE_STATUSES];
const HOUR_MS = 60 * 60 * 1000;
const QUOTE_GRACE_MINUTES = 20;

export const maskPhone = (phone?: string | null) => (phone ? `${phone.slice(0, 2)}XXXXXX${phone.slice(-2)}` : phone);

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking) private readonly repo: Repository<Booking>,
    private readonly dataSource: DataSource,
    private readonly pricing: PricingService,
    private readonly catalog: CatalogService,
    private readonly mechanics: MechanicsService,
    private readonly garages: GaragesService,
    private readonly memberships: MembershipsService,
    private readonly wallet: WalletService,
    private readonly realtime: RealtimeService,
    private readonly dispatcher: BookingDispatchService,
    private readonly config: ConfigService,
  ) {}

  // ---------------------------------------------------------------- customer

  async create(customerId: string, dto: CreateBookingDto) {
    const type = dto.type ?? BookingType.EMERGENCY;
    const open = await this.repo.count({ where: { customerId, status: In(CUSTOMER_OPEN_STATUSES) } });
    if (open) throw new ConflictException('You already have an active booking. Complete or cancel it first.');
    await this.assertNotAbusingCancellations(customerId);

    const item = dto.serviceItemId ? await this.catalog.findById(dto.serviceItemId) : null;
    if (item) {
      if (!item.isActive) throw new BadRequestException('This service is currently unavailable');
      if (item.vehicleType !== dto.vehicleType) throw new BadRequestException('Selected service does not match vehicle type');
      if (type === BookingType.DOORSTEP && item.category !== ServiceCategory.DOORSTEP) {
        throw new BadRequestException('Choose a doorstep service package for scheduled bookings');
      }
      if (type === BookingType.EMERGENCY && item.category !== ServiceCategory.EMERGENCY) {
        throw new BadRequestException('This package is a scheduled doorstep service. Switch to "Schedule service".');
      }
    }
    const scheduledAt = type === BookingType.DOORSTEP ? this.validateSlot(dto.scheduledAt) : null;
    if (type === BookingType.EMERGENCY && dto.scheduledAt) throw new BadRequestException('Emergency requests cannot be scheduled');

    let distanceKm = 0;
    if (dto.preferredMechanicId) {
      const mech = await this.mechanics.getByUserId(dto.preferredMechanicId);
      if (!mech.isOnline || !mech.isAvailable || mech.kycStatus !== KycStatus.APPROVED || this.wallet.isBlocked(this.mechanics.settlementBalance(mech))) {
        throw new BadRequestException('Selected mechanic is no longer available. Please choose another.');
      }
      distanceKm = round2(haversineKm(dto.latitude, dto.longitude, mech.latitude, mech.longitude));
    }

    const config = await this.pricing.getConfig(dto.vehicleType);
    const servicePrice = item?.basePrice ?? 0;
    const estimate = this.pricing.estimateWithConfig(config, distanceKm, servicePrice);
    const visitFee = type === BookingType.DOORSTEP ? 0 : estimate.visitFee;
    const plan = await this.memberships.findActive(customerId, dto.vehicleType);

    const bookingId = await this.dataSource.transaction(async (m) => {
      const users = m.getRepository(User);
      const customer = await users.createQueryBuilder('u').setLock('pessimistic_write').where('u.id = :id', { id: customerId }).getOne();
      const previousDues = customer.pendingDues;
      if (previousDues) await users.update(customerId, { pendingDues: 0 });

      let membershipId: string | null = null;
      let membershipDiscount = 0;
      if (plan && type === BookingType.EMERGENCY && (await this.memberships.consumeVisit(plan.id, m))) {
        membershipId = plan.id;
        membershipDiscount = round2(visitFee + config.platformFee);
      } else if (plan && type === BookingType.DOORSTEP && plan.serviceDiscountPercent > 0) {
        membershipId = plan.id;
        membershipDiscount = round2((servicePrice * plan.serviceDiscountPercent) / 100);
      }

      const saved = await m.getRepository(Booking).save(
        m.getRepository(Booking).create({
          ...dto,
          type,
          scheduledAt,
          vehicleNumber: normalizeVehicleNumber(dto.vehicleNumber),
          code: this.generateCode(),
          otp: String(randomInt(1000, 10000)),
          customerId,
          status: BookingStatus.SEARCHING,
          distanceKm,
          visitFee,
          platformFee: config.platformFee,
          commissionPercent: config.commissionPercent,
          previousDues,
          membershipId,
          membershipDiscount,
          estimatedTotal: round2(Math.max(0, visitFee + servicePrice + config.platformFee + previousDues - membershipDiscount)),
          searchRadiusKm: this.config.get<number>(type === BookingType.DOORSTEP ? 'dispatch.doorstepRadiusKm' : 'dispatch.radiusKm'),
          dispatchRound: 0,
          lastDispatchAt: new Date(),
          timeline: [
            {
              status: BookingStatus.SEARCHING,
              at: new Date().toISOString(),
              note: type === BookingType.DOORSTEP ? 'Doorstep service scheduled' : 'Request created — searching nearby mechanics',
            },
          ],
        }),
      );
      return saved.id;
    });

    const booking = await this.findOrFail(bookingId);
    await this.dispatcher.notify(booking, true);
    return this.getForActor(booking.id, { id: customerId, role: Role.CUSTOMER, email: '' });
  }

  async respondToQuote(id: string, customerId: string, approve: boolean) {
    const booking = await this.findOrFail(id);
    if (booking.customerId !== customerId) throw new ForbiddenException();
    if (approve) {
      await this.transition(id, [BookingStatus.QUOTED], BookingStatus.IN_PROGRESS, {}, 'Estimate approved by customer');
    } else {
      // Declining still pays the mechanic for travelling + inspection (2-step pricing).
      const visitFee = booking.type === BookingType.DOORSTEP ? (await this.pricing.getConfig(booking.vehicleType)).visitFee : booking.visitFee;
      const membershipDiscount = booking.type === BookingType.DOORSTEP ? 0 : booking.membershipDiscount;
      const s = this.pricing.settle({ ...this.settlementBase(booking), visitFee, membershipDiscount, quoteAmount: 0 });
      await this.dataSource.transaction(async (m) => {
        await this.transition(
          id,
          [BookingStatus.QUOTED],
          BookingStatus.COMPLETED,
          { visitFee, membershipDiscount, quoteAmount: 0, quoteItems: null, ...s, completedAt: new Date() },
          'Estimate declined — only visit & inspection charges apply',
          undefined,
          m,
        );
        await this.mechanics.setAvailability(booking.mechanicId, true, m);
      });
    }
    return this.emitUpdate(id);
  }

  async rate(id: string, customerId: string, rating: number, review?: string) {
    const booking = await this.findOrFail(id);
    if (booking.customerId !== customerId) throw new ForbiddenException();
    if (booking.status !== BookingStatus.PAID) throw new BadRequestException('You can rate after payment');
    if (booking.rating) throw new BadRequestException('Already rated');
    await this.repo.update(id, { rating, review: review ?? null });
    await this.mechanics.addRating(booking.mechanicId, rating);
    return this.emitUpdate(id);
  }

  /** Creates (or reuses) a public link family members can open to follow the trip live. */
  async share(id: string, customerId: string) {
    const booking = await this.repo.createQueryBuilder('b').addSelect('b.shareToken').where('b.id = :id', { id }).getOne();
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerId !== customerId) throw new ForbiddenException();
    if (!SHAREABLE_STATUSES.includes(booking.status)) throw new BadRequestException('Live sharing is available only during an active booking');
    let token = booking.shareToken;
    if (!token) {
      token = randomBytes(18).toString('base64url');
      await this.repo.update(id, { shareToken: token });
    }
    return { token, url: `${this.config.get('frontendUrl')}/track/${token}` };
  }

  async publicTrack(token: string) {
    const booking = await this.repo
      .createQueryBuilder('b')
      .leftJoin('b.mechanic', 'mu')
      .addSelect(['mu.id', 'mu.name', 'mu.avatarUrl'])
      .where('b.shareToken = :token', { token })
      .getOne();
    if (!booking) throw new NotFoundException('This tracking link is invalid');
    const live = SHAREABLE_STATUSES.includes(booking.status);
    const result = {
      code: booking.code,
      status: booking.status,
      type: booking.type,
      vehicleType: booking.vehicleType,
      vehicleNumber: booking.vehicleNumber,
      address: live ? booking.address : null,
      destination: live ? { lat: booking.latitude, lng: booking.longitude } : null,
      timeline: booking.timeline.map((t) => ({ status: t.status, at: t.at })),
      live,
      mechanic: null as null | Record<string, unknown>,
      mechanicLocation: null as null | { lat: number; lng: number; at: Date | null },
    };
    if (booking.mechanicId) {
      const p = await this.mechanics.getByUserId(booking.mechanicId);
      result.mechanic = {
        name: booking.mechanic.name,
        avatarUrl: booking.mechanic.avatarUrl,
        rating: p.rating,
        totalJobs: p.totalJobs,
        kycVerified: p.kycStatus === KycStatus.APPROVED,
        policeVerified: p.policeVerified,
        garage: p.garage?.name ?? null,
      };
      if (live && p.latitude !== null) result.mechanicLocation = { lat: p.latitude, lng: p.longitude, at: p.lastLocationAt };
    }
    return result;
  }

  // ---------------------------------------------------------------- mechanic / garage

  /** Requests a mechanic can pick up right now (inside each request's current search radius). */
  async openForMechanic(mechanicUserId: string) {
    const profile = await this.mechanics.getByUserId(mechanicUserId);
    if (!profile.isOnline || profile.latitude === null || profile.kycStatus !== KycStatus.APPROVED) return [];
    if (this.wallet.isBlocked(this.mechanics.settlementBalance(profile))) return [];
    if (this.pricing.isNight() && !profile.policeVerified) return [];

    const maxRadius = this.config.get<number>('dispatch.maxRadiusKm');
    const box = boundingBox(profile.latitude, profile.longitude, maxRadius);
    const distanceExpr = haversineSql('b.latitude', 'b.longitude');
    const { entities, raw } = await this.repo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.serviceItem', 's')
      .leftJoin('b.customer', 'c')
      .addSelect(['c.id', 'c.name'])
      .addSelect(distanceExpr, 'distance_km')
      .where('b.status = :st', { st: BookingStatus.SEARCHING })
      .andWhere('b.vehicleType IN (:...vts)', { vts: profile.vehicleTypes })
      .andWhere('(b.preferredMechanicId IS NULL OR b.preferredMechanicId = :me)', { me: mechanicUserId })
      .andWhere('b.latitude BETWEEN :minLat AND :maxLat AND b.longitude BETWEEN :minLng AND :maxLng', box)
      .andWhere(`${distanceExpr} <= b.searchRadiusKm`)
      .setParameters({ lat: profile.latitude, lng: profile.longitude })
      .orderBy('b.type', 'ASC')
      .addOrderBy('b.createdAt', 'DESC')
      .limit(30)
      .getRawAndEntities();
    return entities.map((b, i) => ({ ...b, distanceKm: round2(parseFloat(raw[i].distance_km)) }));
  }

  /** SEARCHING requests near any of the owner's garages (last 2 hours, or upcoming doorstep slots). */
  async openForOwner(ownerId: string) {
    const garages = (await this.garages.mine(ownerId)).filter((g) => g.isActive && !this.wallet.isBlocked(g.walletBalance));
    if (!garages.length) return [];
    const vehicleTypes = [...new Set(garages.flatMap((g) => g.vehicleTypes))];
    const candidates = await this.repo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.serviceItem', 's')
      .leftJoin('b.customer', 'c')
      .addSelect(['c.id', 'c.name'])
      .where('b.status = :st', { st: BookingStatus.SEARCHING })
      .andWhere('b.preferredMechanicId IS NULL')
      .andWhere('b.vehicleType IN (:...vehicleTypes)', { vehicleTypes })
      .andWhere(`(b.createdAt > now() - interval '2 hours' OR b.type = :doorstep)`, { doorstep: BookingType.DOORSTEP })
      .orderBy('b.createdAt', 'DESC')
      .limit(200)
      .getMany();

    return candidates
      .map((b) => {
        const nearest = garages
          .filter((g) => g.vehicleTypes.includes(b.vehicleType))
          .map((g) => ({ garage: g, d: haversineKm(g.latitude, g.longitude, b.latitude, b.longitude) }))
          .sort((a, c) => a.d - c.d)[0];
        return nearest && nearest.d <= b.searchRadiusKm
          ? { ...b, distanceKm: round2(nearest.d), nearestGarage: { id: nearest.garage.id, name: nearest.garage.name } }
          : null;
      })
      .filter(Boolean);
  }

  async accept(id: string, mechanicUserId: string, note = 'Accepted by mechanic') {
    const profile = await this.mechanics.getByUserId(mechanicUserId);
    this.mechanics.assertCanTakeJobs(profile);
    if (this.pricing.isNight() && !profile.policeVerified) {
      throw new BadRequestException('Night-time requests (10 PM – 6 AM) are only for police-verified partners.');
    }
    const booking = await this.findOrFail(id);
    if (!profile.vehicleTypes.includes(booking.vehicleType)) {
      throw new BadRequestException(`Mechanic does not service ${booking.vehicleType}`);
    }

    const distanceKm =
      profile.latitude !== null ? round2(haversineKm(profile.latitude, profile.longitude, booking.latitude, booking.longitude)) : 0;
    const config = await this.pricing.getConfig(booking.vehicleType);
    const servicePrice = booking.serviceItem?.basePrice ?? 0;
    const estimate = this.pricing.estimateWithConfig(config, distanceKm, servicePrice);
    const visitFee = booking.type === BookingType.DOORSTEP ? 0 : estimate.visitFee;
    const membershipDiscount =
      booking.type === BookingType.EMERGENCY && booking.membershipId ? round2(visitFee + config.platformFee) : booking.membershipDiscount;

    await this.dataSource.transaction(async (m) => {
      const freed = await this.mechanics.setAvailability(mechanicUserId, false, m);
      if (!freed.affected) throw new BadRequestException('Mechanic not found');
      const busy = await m.query(`SELECT 1 FROM bookings WHERE "mechanicId" = $1 AND status = ANY($2) LIMIT 1`, [
        mechanicUserId,
        ACTIVE_STATUSES,
      ]);
      if (busy.length) throw new BadRequestException('Mechanic is already on another job');
      await this.transition(
        id,
        [BookingStatus.SEARCHING],
        BookingStatus.ACCEPTED,
        {
          mechanicId: mechanicUserId,
          garageId: profile.garageId,
          distanceKm,
          visitFee,
          platformFee: config.platformFee,
          commissionPercent: config.commissionPercent,
          membershipDiscount,
          estimatedTotal: round2(Math.max(0, visitFee + servicePrice + config.platformFee + booking.previousDues - membershipDiscount)),
          acceptedAt: new Date(),
        },
        note,
        { sql: '("preferredMechanicId" IS NULL OR "preferredMechanicId" = :mid)', params: { mid: mechanicUserId } },
        m,
      );
    });
    this.realtime.toRole(Role.MECHANIC, 'booking:taken', { bookingId: id });
    this.realtime.toRole(Role.GARAGE_OWNER, 'booking:taken', { bookingId: id });
    return this.emitUpdate(id);
  }

  async assign(id: string, ownerId: string, mechanicUserId: string) {
    const profile = await this.garages.assertMechanicInOwnerGarages(mechanicUserId, ownerId);
    if (!profile.isOnline) throw new BadRequestException('Mechanic must be online to be assigned');
    return this.accept(id, mechanicUserId, `Assigned by ${profile.garage.name}`);
  }

  async arrive(id: string, mechanicUserId: string, otp: string) {
    const booking = await this.repo.createQueryBuilder('b').addSelect('b.otp').where('b.id = :id', { id }).getOne();
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.mechanicId !== mechanicUserId) throw new ForbiddenException();
    if (booking.otp !== otp) throw new BadRequestException('Incorrect OTP. Ask the customer for the 4 digit code.');
    await this.transition(id, [BookingStatus.ACCEPTED], BookingStatus.ARRIVED, {}, 'Mechanic arrived & OTP verified');
    return this.emitUpdate(id);
  }

  /**
   * Digital estimate (step 2 of 2-step pricing). Lines linked to the rate card are compared with the
   * platform's standard rate, spare parts above a threshold need the shop bill photo, and doorstep
   * packages keep their fixed price.
   */
  async quote(id: string, mechanicUserId: string, items: QuoteItemDto[]) {
    const booking = await this.findOrFail(id);
    if (booking.mechanicId !== mechanicUserId) throw new ForbiddenException();
    const billLimit = this.config.get<number>('policy.partBillRequiredAbove');
    const refs = new Map(
      (await this.catalog.findByIds([...new Set(items.map((i) => i.serviceItemId).filter(Boolean))])).map((s) => [s.id, s]),
    );

    const lines: QuoteItem[] = items.map((i) => {
      if (i.kind === QuoteItemKind.PART && i.amount > billLimit && !i.billPhotoUrl) {
        throw new BadRequestException(`Attach the shop bill photo for "${i.title}" (spare parts above ₹${billLimit}).`);
      }
      const ref = i.serviceItemId ? refs.get(i.serviceItemId) : null;
      if (i.serviceItemId && (!ref || ref.vehicleType !== booking.vehicleType)) {
        throw new BadRequestException(`"${i.title}" is not a valid service for this vehicle`);
      }
      const standardMax = ref ? this.catalog.standardMax(ref) : null;
      return {
        title: i.title,
        amount: round2(i.amount),
        kind: i.kind,
        serviceItemId: ref?.id ?? null,
        billPhotoUrl: i.billPhotoUrl ?? null,
        standardMax,
        aboveStandard: standardMax !== null && i.amount > standardMax,
      };
    });

    if (booking.type === BookingType.DOORSTEP) {
      const pkg = lines.find((l) => l.serviceItemId === booking.serviceItemId);
      if (!pkg) throw new BadRequestException(`Include the booked package "${booking.serviceItem?.name}" in the estimate`);
      if (pkg.amount !== booking.serviceItem.basePrice) {
        throw new BadRequestException(`"${booking.serviceItem.name}" has a fixed price of ₹${booking.serviceItem.basePrice}`);
      }
      pkg.aboveStandard = false;
    }

    const quoteAmount = round2(lines.reduce((sum, l) => sum + l.amount, 0));
    const preview = this.pricing.settle({ ...this.settlementBase(booking), quoteAmount });
    const flagged = lines.filter((l) => l.aboveStandard).length;
    await this.transition(
      id,
      [BookingStatus.ARRIVED, BookingStatus.QUOTED],
      BookingStatus.QUOTED,
      { quoteItems: lines, quoteAmount, totalAmount: preview.totalAmount },
      `Estimate shared: ₹${quoteAmount}${flagged ? ` (${flagged} item${flagged > 1 ? 's' : ''} above standard rate)` : ''}`,
    );
    return this.emitUpdate(id);
  }

  async complete(id: string, mechanicUserId: string) {
    const booking = await this.findOrFail(id);
    if (booking.mechanicId !== mechanicUserId) throw new ForbiddenException();
    const s = this.pricing.settle({ ...this.settlementBase(booking), quoteAmount: booking.quoteAmount });
    await this.dataSource.transaction(async (m) => {
      await this.transition(id, [BookingStatus.IN_PROGRESS], BookingStatus.COMPLETED, { ...s, completedAt: new Date() }, 'Work completed', undefined, m);
      await this.mechanics.setAvailability(mechanicUserId, true, m);
      await this.mechanics.recordJob(mechanicUserId, m);
    });
    return this.emitUpdate(id);
  }

  // ---------------------------------------------------------------- cancellation

  async cancel(id: string, actor: AuthUser, reason: string) {
    const booking = await this.findOrFail(id);

    if (actor.role === Role.MECHANIC) {
      if (booking.mechanicId !== actor.id) throw new ForbiddenException();
      // Mechanic backs out before reaching: the request goes back to the pool with a fresh search.
      await this.dataSource.transaction(async (m) => {
        await this.transition(
          id,
          [BookingStatus.ACCEPTED],
          BookingStatus.SEARCHING,
          {
            mechanicId: null,
            garageId: null,
            acceptedAt: null,
            preferredMechanicId: null,
            dispatchRound: 0,
            lastDispatchAt: new Date(),
            searchRadiusKm: this.config.get<number>(booking.type === BookingType.DOORSTEP ? 'dispatch.doorstepRadiusKm' : 'dispatch.radiusKm'),
          },
          `Mechanic released the job: ${reason}`,
          undefined,
          m,
        );
        await this.mechanics.setAvailability(actor.id, true, m);
      });
      await this.dispatcher.notify(await this.findOrFail(id), true);
      return this.emitUpdate(id);
    }

    const isCustomer = actor.id === booking.customerId;
    const quoteOverdue = isCustomer && this.isQuoteOverdue(booking);
    const allowed =
      actor.role === Role.SUPER_ADMIN
        ? [BookingStatus.SEARCHING, ...ACTIVE_STATUSES]
        : isCustomer
          ? [BookingStatus.SEARCHING, BookingStatus.ACCEPTED, ...(quoteOverdue ? [BookingStatus.ARRIVED] : [])]
          : [];
    if (!allowed.length) throw new ForbiddenException();
    if (!allowed.includes(booking.status)) {
      throw new BadRequestException(
        isCustomer
          ? `The mechanic has already reached you. Decline the estimate instead — only visit charges apply. If no estimate arrives within ${QUOTE_GRACE_MINUTES} minutes you can cancel for free.`
          : 'Booking can no longer be cancelled',
      );
    }

    const fee = isCustomer && !quoteOverdue ? await this.cancellationFeeFor(booking) : 0;
    await this.closeAsCancelled(booking, isCustomer ? Role.CUSTOMER : Role.SUPER_ADMIN, reason, fee);
    return this.emitUpdate(id);
  }

  /** Mechanic reached but never sent an estimate: the customer must not be held hostage. */
  private isQuoteOverdue(booking: Booking) {
    if (booking.status !== BookingStatus.ARRIVED) return false;
    const arrived = [...(booking.timeline ?? [])].reverse().find((t) => t.status === BookingStatus.ARRIVED);
    return !!arrived && Date.now() - new Date(arrived.at).getTime() > QUOTE_GRACE_MINUTES * 60_000;
  }

  /** Auto-cancel used by the dispatch scheduler when nobody accepts in time. Never charges the customer. */
  async systemCancel(booking: Booking, reason: string) {
    try {
      await this.closeAsCancelled(booking, 'SYSTEM', reason, 0);
    } catch (err) {
      if (err instanceof ConflictException) return; // accepted in the meantime
      throw err;
    }
    this.realtime.toUser(booking.customerId, 'booking:expired', { bookingId: booking.id, reason });
    await this.emitUpdate(booking.id);
  }

  /**
   * Free while searching and within the grace window after acceptance (doorstep: until 2h before the slot).
   * After that the cancellation fee compensates the partner who is already on the way.
   */
  private async cancellationFeeFor(booking: Booking) {
    if (booking.status !== BookingStatus.ACCEPTED) return 0;
    const now = Date.now();
    const late =
      booking.type === BookingType.DOORSTEP
        ? booking.scheduledAt.getTime() - now < 2 * HOUR_MS
        : now - booking.acceptedAt.getTime() > this.config.get<number>('policy.freeCancelMinutes') * 60 * 1000;
    return late ? (await this.pricing.getConfig(booking.vehicleType)).cancellationFee : 0;
  }

  private async closeAsCancelled(booking: Booking, by: string, reason: string, fee: number) {
    await this.dataSource.transaction(async (m) => {
      await this.transition(
        booking.id,
        [BookingStatus.SEARCHING, ...ACTIVE_STATUSES],
        BookingStatus.CANCELLED,
        { cancelReason: reason, cancelledBy: by, cancellationFee: fee },
        `Cancelled${by === 'SYSTEM' ? ' automatically' : ''}: ${reason}${fee ? ` (cancellation fee ₹${fee})` : ''}`,
        undefined,
        m,
      );
      if (booking.mechanicId) await this.mechanics.setAvailability(booking.mechanicId, true, m);
      // Dues carried into this booking go back on the customer's account, plus any new fee.
      const owed = round2(booking.previousDues + fee);
      if (owed) await m.getRepository(User).increment({ id: booking.customerId }, 'pendingDues', owed);
      if (booking.membershipId && booking.type === BookingType.EMERGENCY) await this.memberships.refundVisit(booking.membershipId, m);
      if (fee) await this.wallet.adjustForBooking(booking, fee, `Cancellation compensation · ${booking.code}`, m);
    });
  }

  private async assertNotAbusingCancellations(customerId: string) {
    const max = this.config.get<number>('policy.maxCancellationsPerDay');
    const recent = await this.repo.count({
      where: { customerId, status: BookingStatus.CANCELLED, cancelledBy: Role.CUSTOMER, createdAt: MoreThan(new Date(Date.now() - 24 * HOUR_MS)) },
    });
    if (recent >= max) {
      throw new BadRequestException(`You cancelled ${recent} bookings in the last 24 hours. To keep mechanics safe from fake requests, please try again later.`);
    }
  }

  // ---------------------------------------------------------------- payment hook

  /** Called by PaymentsService once money is collected. Settles the partner wallet. */
  async markPaid(id: string, method: PaymentMethod, m: EntityManager) {
    const booking = await m.getRepository(Booking).findOne({ where: { id } });
    await this.transition(id, [BookingStatus.COMPLETED], BookingStatus.PAID, { paymentMethod: method }, `Paid via ${method}`, undefined, m);
    // ONLINE: platform holds the money and owes the partner their earning.
    // CASH: partner holds the money and owes the platform its share.
    if (method === PaymentMethod.ONLINE) {
      await this.wallet.adjustForBooking(booking, booking.partnerEarning, `Earning · ${booking.code}`, m);
    } else {
      await this.wallet.adjustForBooking(booking, -booking.commissionAmount, `Platform share of cash job · ${booking.code}`, m);
    }
    return booking;
  }

  // ---------------------------------------------------------------- queries

  async list(actor: AuthUser, q: ListBookingsQueryDto) {
    const qb = this.baseQuery().orderBy('b.createdAt', 'DESC');
    if (actor.role === Role.CUSTOMER) qb.andWhere('b.customerId = :uid', { uid: actor.id });
    if (actor.role === Role.MECHANIC) qb.andWhere('b.mechanicId = :uid', { uid: actor.id });
    if (actor.role === Role.GARAGE_OWNER) {
      const ids = await this.garages.ownerGarageIds(actor.id);
      qb.andWhere('b.garageId IN (:...ids)', { ids: ids.length ? ids : [null] });
    }
    if (q.status) qb.andWhere('b.status = :st', { st: q.status });
    if (q.type) qb.andWhere('b.type = :type', { type: q.type });
    if (q.search) qb.andWhere('(b.code ILIKE :s OR b.vehicleNumber ILIKE :s OR b.address ILIKE :s)', { s: `%${q.search}%` });
    const [items, total] = await qb.skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    if (actor.role !== Role.SUPER_ADMIN) items.forEach((b) => this.maskContacts(b, actor));
    return paginate(items, total, q);
  }

  async active(actor: AuthUser) {
    const field = actor.role === Role.MECHANIC ? 'mechanicId' : 'customerId';
    const statuses = actor.role === Role.MECHANIC ? [...ACTIVE_STATUSES, BookingStatus.COMPLETED] : CUSTOMER_OPEN_STATUSES;
    const found = await this.repo.findOne({
      where: { [field]: actor.id, status: In(statuses) },
      order: { createdAt: 'DESC' },
      select: { id: true },
    });
    return found ? this.getForActor(found.id, actor) : null;
  }

  async getForActor(id: string, actor: AuthUser) {
    const booking = await this.baseQuery().where('b.id = :id', { id }).getOne();
    if (!booking) throw new NotFoundException('Booking not found');
    const allowed =
      actor.role === Role.SUPER_ADMIN ||
      booking.customerId === actor.id ||
      booking.mechanicId === actor.id ||
      booking.garage?.ownerId === actor.id ||
      (actor.role === Role.MECHANIC && booking.status === BookingStatus.SEARCHING);
    if (!allowed) throw new ForbiddenException();

    const result: Booking & {
      otp?: string;
      mechanicLocation?: { lat: number; lng: number } | null;
      mechanicProfile?: Record<string, unknown> | null;
    } = this.maskContacts(booking, actor);
    if (booking.customerId === actor.id) {
      const { otp } = await this.repo.createQueryBuilder('b').addSelect('b.otp').where('b.id = :id', { id }).getOne();
      result.otp = otp;
    }
    if (booking.mechanicId) {
      const p = await this.mechanics.getByUserId(booking.mechanicId);
      result.mechanicProfile = {
        rating: p.rating,
        ratingCount: p.ratingCount,
        totalJobs: p.totalJobs,
        experienceYears: p.experienceYears,
        kycVerified: p.kycStatus === KycStatus.APPROVED,
        policeVerified: p.policeVerified,
        garage: p.garage ? { id: p.garage.id, name: p.garage.name, isVerified: p.garage.isVerified } : null,
      };
      result.mechanicLocation = ACTIVE_STATUSES.includes(booking.status) && p.latitude !== null ? { lat: p.latitude, lng: p.longitude } : null;
    }
    return result;
  }

  // ---------------------------------------------------------------- internals

  /**
   * Phone numbers are only revealed between the two parties while the job is live, which removes the
   * easy path to "next time call me directly" cash deals. Everything else goes through in-app chat.
   */
  private maskContacts(booking: Booking, actor: AuthUser) {
    if (actor.role === Role.SUPER_ADMIN) return booking;
    const live = ACTIVE_STATUSES.includes(booking.status);
    const isCustomer = booking.customerId === actor.id;
    const isPartner = booking.mechanicId === actor.id || booking.garage?.ownerId === actor.id;
    if (booking.customer && !isCustomer && !(live && isPartner)) booking.customer.phone = maskPhone(booking.customer.phone);
    if (booking.mechanic && !isPartner && !(live && isCustomer)) booking.mechanic.phone = maskPhone(booking.mechanic.phone);
    return booking;
  }

  private settlementBase(booking: Booking) {
    return {
      visitFee: booking.visitFee,
      platformFee: booking.platformFee,
      commissionPercent: booking.commissionPercent,
      previousDues: booking.previousDues,
      membershipDiscount: booking.membershipDiscount,
    };
  }

  private validateSlot(value?: string) {
    const at = new Date(value);
    if (Number.isNaN(at.getTime())) throw new BadRequestException('Choose a valid date & time slot');
    const now = Date.now();
    if (at.getTime() < now + HOUR_MS) throw new BadRequestException('Pick a slot at least 1 hour from now');
    if (at.getTime() > now + 14 * 24 * HOUR_MS) throw new BadRequestException('Slots can be booked up to 14 days ahead');
    const istHour = new Date(at.getTime() + 330 * 60 * 1000).getUTCHours();
    if (istHour < 8 || istHour > 19) throw new BadRequestException('Doorstep slots are available between 8 AM and 8 PM');
    return at;
  }

  private baseQuery() {
    return this.repo
      .createQueryBuilder('b')
      .leftJoin('b.customer', 'c')
      .addSelect(['c.id', 'c.name', 'c.phone', 'c.avatarUrl'])
      .leftJoin('b.mechanic', 'mu')
      .addSelect(['mu.id', 'mu.name', 'mu.phone', 'mu.avatarUrl'])
      .leftJoinAndSelect('b.garage', 'g')
      .leftJoinAndSelect('b.serviceItem', 's');
  }

  async findOrFail(id: string) {
    const booking = await this.repo.findOne({ where: { id }, relations: { serviceItem: true, garage: true } });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  /**
   * Atomic state change guarded by the expected current status, so two actors
   * (e.g. two mechanics accepting the same request) can never both succeed.
   */
  private async transition(
    id: string,
    from: BookingStatus[],
    to: BookingStatus,
    set: QueryDeepPartialEntity<Booking>,
    note: string,
    extra?: { sql: string; params: Record<string, unknown> },
    manager?: EntityManager,
  ) {
    const entry = [{ status: to, at: new Date().toISOString(), note }];
    const qb = (manager ?? this.dataSource.manager)
      .createQueryBuilder()
      .update(Booking)
      .set({ ...set, status: to, timeline: () => `"timeline" || CAST(:entry AS jsonb)` })
      .where('id = :id AND status IN (:...from)', { id, from })
      .setParameter('entry', JSON.stringify(entry));
    if (extra) qb.andWhere(extra.sql, extra.params);
    const res = await qb.execute();
    if (!res.affected) throw new ConflictException('This booking was updated by someone else. Please refresh.');
  }

  async emitUpdate(id: string) {
    const booking = await this.baseQuery().where('b.id = :id', { id }).getOne();
    const payload = { bookingId: id, status: booking.status };
    const recipients = [booking.customerId, booking.mechanicId, booking.garage?.ownerId].filter(Boolean);
    this.realtime.toUsers(recipients, 'booking:updated', payload);
    this.realtime.toRole(Role.SUPER_ADMIN, 'booking:updated', payload);
    return booking;
  }

  private generateCode() {
    return `RM${Date.now().toString(36).toUpperCase().slice(-6)}${randomInt(100, 1000)}`;
  }
}
