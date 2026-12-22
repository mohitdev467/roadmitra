import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { AuthUser } from '../../../common/decorators';
import { paginate, PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { BookingStatus, PaymentMethod, PaymentPurpose, PaymentStatus, Role, WalletOwnerType } from '../../../common/enums';
import { Booking } from '../../bookings/entities/booking.entity';
import { BookingsService } from '../../bookings/services/bookings.service';
import { MailService } from '../../mail/services/mail.service';
import { UserMembership } from '../../memberships/entities/user-membership.entity';
import { MembershipsService } from '../../memberships/services/memberships.service';
import { RealtimeService } from '../../realtime/services/realtime.service';
import { User } from '../../users/entities/user.entity';
import { WalletService } from '../../wallet/services/wallet.service';
import { VerifyPaymentDto, WalletTopupDto } from '../dto/payments.dto';
import { Payment } from '../entities/payment.entity';

interface GatewayOrder {
  orderId: string;
  amount: number;
  currency: 'INR';
  keyId: string | null;
  mock: boolean;
  description: string;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Payment) private readonly repo: Repository<Payment>,
    private readonly dataSource: DataSource,
    private readonly bookings: BookingsService,
    private readonly memberships: MembershipsService,
    private readonly wallet: WalletService,
    private readonly realtime: RealtimeService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  private get keys() {
    return this.config.get<{ keyId?: string; keySecret?: string }>('razorpay');
  }

  /** Without Razorpay keys the platform runs in mock mode (dev / demo). */
  get isMock() {
    return !this.keys.keyId || !this.keys.keySecret;
  }

  // ---------------------------------------------------------------- orders

  async createOrder(bookingId: string, customerId: string) {
    const booking = await this.dataSource.getRepository(Booking).findOne({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerId !== customerId) throw new ForbiddenException();
    if (booking.status !== BookingStatus.COMPLETED) throw new BadRequestException('Booking is not ready for payment');
    if (booking.totalAmount <= 0) {
      // Fully covered by membership: settle instantly without the gateway.
      await this.dataSource.transaction((m) => this.bookings.markPaid(booking.id, PaymentMethod.ONLINE, m));
      await this.afterBookingPaid(booking.id);
      return { covered: true };
    }
    const order = await this.gatewayOrder(booking.totalAmount, booking.code, `Booking ${booking.code}`, { bookingId });
    await this.saveOrder(order, {
      purpose: PaymentPurpose.BOOKING,
      userId: customerId,
      bookingId,
      amount: booking.totalAmount,
      commissionAmount: booking.commissionAmount,
      partnerAmount: booking.partnerEarning,
    });
    return { ...order, bookingCode: booking.code };
  }

  async createMembershipOrder(customerId: string, planId: string, vehicleNumber?: string) {
    const membership = await this.memberships.createPending(customerId, planId, vehicleNumber);
    const plan = await this.memberships.findPlan(planId);
    const order = await this.gatewayOrder(plan.price, `MB-${membership.id.slice(0, 8)}`, plan.name, { membershipId: membership.id });
    await this.saveOrder(order, {
      purpose: PaymentPurpose.MEMBERSHIP,
      userId: customerId,
      referenceId: membership.id,
      amount: plan.price,
      commissionAmount: plan.price,
    });
    return { ...order, membershipId: membership.id };
  }

  async createWalletTopup(actor: AuthUser, dto: WalletTopupDto) {
    const { wallets, managedBy } = await this.wallet.walletsFor(actor);
    if (managedBy) throw new ForbiddenException(`${managedBy} settles your commission. Ask your garage owner to clear dues.`);
    const target = dto.ownerId ? wallets.find((w) => w.ownerId === dto.ownerId) : wallets[0];
    if (!target) throw new ForbiddenException('You cannot top up this wallet');
    const order = await this.gatewayOrder(dto.amount, `WL-${target.ownerId.slice(0, 8)}`, `Wallet top-up · ${target.name}`, {
      ownerType: target.ownerType,
      ownerId: target.ownerId,
    });
    await this.saveOrder(order, {
      purpose: PaymentPurpose.WALLET_TOPUP,
      userId: actor.id,
      referenceId: target.ownerId,
      amount: dto.amount,
    });
    return { ...order, ownerType: target.ownerType };
  }

  // ---------------------------------------------------------------- verification

  async verify(dto: VerifyPaymentDto, actor: AuthUser) {
    const payment = await this.repo.findOne({ where: { gatewayOrderId: dto.orderId } });
    if (!payment) throw new NotFoundException('Payment order not found');
    if (payment.userId !== actor.id) throw new ForbiddenException();
    if (payment.status === PaymentStatus.SUCCESS) return { success: true, purpose: payment.purpose };

    if (!this.isSignatureValid(dto)) {
      await this.repo.update(payment.id, { status: PaymentStatus.FAILED, gatewayPaymentId: dto.paymentId });
      throw new BadRequestException('Payment verification failed');
    }

    await this.dataSource.transaction(async (m) => {
      const res = await m
        .getRepository(Payment)
        .update({ id: payment.id, status: PaymentStatus.CREATED }, { status: PaymentStatus.SUCCESS, gatewayPaymentId: dto.paymentId });
      if (!res.affected) return; // verified concurrently
      if (payment.purpose === PaymentPurpose.BOOKING) {
        await this.bookings.markPaid(payment.bookingId, PaymentMethod.ONLINE, m);
      } else if (payment.purpose === PaymentPurpose.MEMBERSHIP) {
        await this.memberships.activate(payment.referenceId, m);
      } else {
        const ownerType = actor.role === Role.MECHANIC ? WalletOwnerType.MECHANIC : WalletOwnerType.GARAGE;
        await this.wallet.adjust(ownerType, payment.referenceId, payment.amount, 'Wallet top-up', null, m);
      }
    });

    if (payment.purpose === PaymentPurpose.BOOKING) await this.afterBookingPaid(payment.bookingId);
    if (payment.purpose === PaymentPurpose.MEMBERSHIP) await this.afterMembershipPaid(payment.referenceId);
    if (payment.purpose === PaymentPurpose.WALLET_TOPUP) this.realtime.toUser(actor.id, 'wallet:updated', { ownerId: payment.referenceId });
    return { success: true, purpose: payment.purpose };
  }

  /** Mechanic confirms cash collected; the platform share is debited from the partner wallet. */
  async recordCash(bookingId: string, mechanicUserId: string) {
    const booking = await this.dataSource.getRepository(Booking).findOne({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.mechanicId !== mechanicUserId) throw new ForbiddenException();
    if (booking.status !== BookingStatus.COMPLETED) throw new BadRequestException('Booking is not ready for payment');

    await this.dataSource.transaction(async (m) => {
      await m.getRepository(Payment).save(
        m.getRepository(Payment).create({
          purpose: PaymentPurpose.BOOKING,
          userId: booking.customerId,
          bookingId,
          amount: booking.totalAmount,
          method: PaymentMethod.CASH,
          status: PaymentStatus.SUCCESS,
          commissionAmount: booking.commissionAmount,
          partnerAmount: booking.partnerEarning,
        }),
      );
      await this.bookings.markPaid(bookingId, PaymentMethod.CASH, m);
    });
    await this.afterBookingPaid(bookingId);
    return { success: true };
  }

  async list(actor: AuthUser, q: PaginationQueryDto) {
    const qb = this.repo.createQueryBuilder('p').leftJoinAndSelect('p.booking', 'b').orderBy('p.createdAt', 'DESC');
    if (actor.role === Role.CUSTOMER) qb.andWhere('p.userId = :uid', { uid: actor.id });
    if (actor.role === Role.MECHANIC) qb.andWhere('(b.mechanicId = :uid OR p.userId = :uid)', { uid: actor.id });
    if (actor.role === Role.GARAGE_OWNER) qb.leftJoin('b.garage', 'g').andWhere('(g.ownerId = :uid OR p.userId = :uid)', { uid: actor.id });
    const [items, total] = await qb.skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    return paginate(items, total, q);
  }

  // ---------------------------------------------------------------- internals

  private async gatewayOrder(amount: number, receipt: string, description: string, notes: Record<string, string>): Promise<GatewayOrder> {
    const amountPaise = Math.round(amount * 100);
    let orderId: string;
    if (this.isMock) {
      orderId = `mock_order_${randomBytes(8).toString('hex')}`;
    } else {
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Basic ' + Buffer.from(`${this.keys.keyId}:${this.keys.keySecret}`).toString('base64'),
        },
        body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt: receipt.slice(0, 40), notes }),
      });
      if (!res.ok) {
        this.logger.error(`Razorpay order failed: ${res.status} ${await res.text()}`);
        throw new BadGatewayException('Payment gateway unavailable. Please try again.');
      }
      orderId = ((await res.json()) as { id: string }).id;
    }
    return { orderId, amount: amountPaise, currency: 'INR', keyId: this.keys.keyId ?? null, mock: this.isMock, description };
  }

  private saveOrder(order: GatewayOrder, data: Partial<Payment>) {
    return this.repo.save(
      this.repo.create({ ...data, method: PaymentMethod.ONLINE, status: PaymentStatus.CREATED, gatewayOrderId: order.orderId }),
    );
  }

  private isSignatureValid(dto: VerifyPaymentDto) {
    if (this.isMock) return dto.orderId.startsWith('mock_order_') && dto.signature === 'mock_signature';
    const expected = createHmac('sha256', this.keys.keySecret).update(`${dto.orderId}|${dto.paymentId}`).digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(dto.signature);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  private async afterBookingPaid(bookingId: string) {
    const booking = await this.dataSource.getRepository(Booking).findOne({ where: { id: bookingId }, relations: { customer: true, garage: true } });
    const payload = { bookingId, status: BookingStatus.PAID };
    this.realtime.toUsers([booking.customerId, booking.mechanicId, booking.garage?.ownerId].filter(Boolean), 'booking:updated', payload);
    this.realtime.toRole(Role.SUPER_ADMIN, 'booking:updated', payload);
    await this.mail.sendBookingReceipt(
      booking.customer.email,
      booking.customer.name,
      { ...booking, paymentMethod: booking.paymentMethod ?? PaymentMethod.ONLINE },
      `${this.config.get('frontendUrl')}/app/bookings/${booking.id}`,
    );
  }

  private async afterMembershipPaid(membershipId: string) {
    const membership = await this.dataSource.getRepository(UserMembership).findOne({ where: { id: membershipId }, relations: { plan: true } });
    const user = await this.dataSource.getRepository(User).findOne({ where: { id: membership.userId } });
    this.realtime.toUser(user.id, 'membership:activated', { membershipId });
    await this.mail.sendMembershipActivated(
      user.email,
      user.name,
      { name: membership.plan.name, freeVisits: membership.visitsTotal, endsAt: membership.endsAt },
      `${this.config.get('frontendUrl')}/app/membership`,
    );
  }
}
