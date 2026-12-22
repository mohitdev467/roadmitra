import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { BookingStatus, BookingType, PaymentMethod, QuoteItemKind, VehicleType } from '../../../common/enums';
import { numericTransformer } from '../../../common/transformers/numeric.transformer';
import { ServiceItem } from '../../catalog/entities/service-item.entity';
import { Garage } from '../../garages/entities/garage.entity';
import { User } from '../../users/entities/user.entity';

export interface QuoteItem {
  title: string;
  amount: number;
  kind: QuoteItemKind;
  serviceItemId?: string | null;
  billPhotoUrl?: string | null;
  /** Platform standard rate for this job; amounts above it are flagged to the customer */
  standardMax?: number | null;
  aboveStandard?: boolean;
}

export interface TimelineEntry {
  status: BookingStatus;
  at: string;
  note?: string;
}

@Entity('bookings')
@Index(['status', 'createdAt'])
@Index(['latitude', 'longitude'])
export class Booking extends AppBaseEntity {
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 16 })
  code: string;

  @Index()
  @Column({ type: 'uuid' })
  customerId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'customerId' })
  customer: User;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  mechanicId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'mechanicId' })
  mechanic: User | null;

  /** When set, only this mechanic receives the request */
  @Column({ type: 'uuid', nullable: true })
  preferredMechanicId: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  garageId: string | null;

  @ManyToOne(() => Garage, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'garageId' })
  garage: Garage | null;

  @Column({ type: 'uuid', nullable: true })
  serviceItemId: string | null;

  @ManyToOne(() => ServiceItem, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'serviceItemId' })
  serviceItem: ServiceItem | null;

  @Column({ type: 'enum', enum: BookingType, default: BookingType.EMERGENCY })
  type: BookingType;

  /** Slot for DOORSTEP bookings */
  @Column({ type: 'timestamptz', nullable: true })
  scheduledAt: Date | null;

  @Column({ type: 'enum', enum: VehicleType })
  vehicleType: VehicleType;

  @Column({ type: 'varchar', length: 20, nullable: true })
  vehicleNumber: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  vehicleModel: string | null;

  @Column({ type: 'text' })
  issueDescription: string;

  @Column({ type: 'double precision' })
  latitude: number;

  @Column({ type: 'double precision' })
  longitude: number;

  @Column({ type: 'varchar', length: 300 })
  address: string;

  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.SEARCHING })
  status: BookingStatus;

  @Column({ type: 'varchar', length: 6, select: false })
  otp: string;

  @Column({ type: 'numeric', precision: 8, scale: 2, nullable: true, transformer: numericTransformer })
  distanceKm: number | null;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  visitFee: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  platformFee: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 0, transformer: numericTransformer })
  commissionPercent: number;

  /** Estimate shown at booking time (visit + indicative service price + platform fee) */
  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  estimatedTotal: number;

  @Column({ type: 'jsonb', nullable: true })
  quoteItems: QuoteItem[] | null;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  quoteAmount: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  totalAmount: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  commissionAmount: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  partnerEarning: number;

  /** Unpaid cancellation fees from earlier bookings, collected on this bill */
  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  previousDues: number;

  @Column({ type: 'uuid', nullable: true })
  membershipId: string | null;

  /** Visit / platform fee waived by an RSA membership (borne by the platform, not the partner) */
  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  membershipDiscount: number;

  /** Fee charged when the customer cancels after the free-cancellation window */
  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  cancellationFee: number;

  /** CUSTOMER / SUPER_ADMIN / SYSTEM */
  @Column({ type: 'varchar', length: 20, nullable: true })
  cancelledBy: string | null;

  @Column({ type: 'enum', enum: PaymentMethod, nullable: true })
  paymentMethod: PaymentMethod | null;

  /** Public token for "share live trip" links */
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 40, nullable: true, select: false })
  shareToken: string | null;

  /** Auto-search state: radius grows every wave until someone accepts */
  @Column({ type: 'numeric', precision: 6, scale: 2, default: 5, transformer: numericTransformer })
  searchRadiusKm: number;

  @Column({ type: 'int', default: 0 })
  dispatchRound: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastDispatchAt: Date | null;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  timeline: TimelineEntry[];

  @Column({ type: 'timestamptz', nullable: true })
  acceptedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  cancelReason: string | null;

  @Column({ type: 'int', nullable: true })
  rating: number | null;

  @Column({ type: 'text', nullable: true })
  review: string | null;
}
