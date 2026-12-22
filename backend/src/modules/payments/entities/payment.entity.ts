import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { PaymentMethod, PaymentPurpose, PaymentStatus } from '../../../common/enums';
import { numericTransformer } from '../../../common/transformers/numeric.transformer';
import { Booking } from '../../bookings/entities/booking.entity';

@Entity('payments')
export class Payment extends AppBaseEntity {
  @Column({ type: 'enum', enum: PaymentPurpose, default: PaymentPurpose.BOOKING })
  purpose: PaymentPurpose;

  /** Who paid (customer for bookings / memberships, partner for wallet top-ups) */
  @Index()
  @Column({ type: 'uuid', nullable: true })
  userId: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  bookingId: string | null;

  @ManyToOne(() => Booking, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'bookingId' })
  booking: Booking | null;

  /** Membership id (MEMBERSHIP) or wallet owner id (WALLET_TOPUP) */
  @Column({ type: 'uuid', nullable: true })
  referenceId: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  amount: number;

  @Column({ type: 'enum', enum: PaymentMethod })
  method: PaymentMethod;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.CREATED })
  status: PaymentStatus;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 80, nullable: true })
  gatewayOrderId: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  gatewayPaymentId: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  commissionAmount: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  partnerAmount: number;
}
