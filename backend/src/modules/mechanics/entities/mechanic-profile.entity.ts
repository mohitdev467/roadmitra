import { Column, Entity, Index, JoinColumn, ManyToOne, OneToOne } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { KycStatus, VehicleType } from '../../../common/enums';
import { numericTransformer } from '../../../common/transformers/numeric.transformer';
import { Garage } from '../../garages/entities/garage.entity';
import { User } from '../../users/entities/user.entity';

@Entity('mechanic_profiles')
@Index(['isOnline', 'isAvailable', 'kycStatus'])
@Index(['latitude', 'longitude'])
export class MechanicProfile extends AppBaseEntity {
  @Index({ unique: true })
  @Column({ type: 'uuid' })
  userId: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  garageId: string | null;

  @ManyToOne(() => Garage, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'garageId' })
  garage: Garage | null;

  @Column({ type: 'simple-array' })
  vehicleTypes: VehicleType[];

  @Column({ type: 'simple-array', nullable: true })
  skills: string[] | null;

  @Column({ type: 'int', default: 0 })
  experienceYears: number;

  @Column({ type: 'text', nullable: true })
  bio: string | null;

  @Column({ type: 'boolean', default: false })
  isOnline: boolean;

  /** false while the mechanic is busy on an active job */
  @Column({ type: 'boolean', default: true })
  isAvailable: boolean;

  @Column({ type: 'double precision', nullable: true })
  latitude: number | null;

  @Column({ type: 'double precision', nullable: true })
  longitude: number | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastLocationAt: Date | null;

  @Column({ type: 'enum', enum: KycStatus, default: KycStatus.PENDING })
  kycStatus: KycStatus;

  @Column({ type: 'varchar', length: 4, nullable: true })
  aadhaarLast4: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  drivingLicenseNo: string | null;

  @Column({ type: 'varchar', nullable: true })
  aadhaarDocUrl: string | null;

  @Column({ type: 'varchar', nullable: true })
  licenseDocUrl: string | null;

  @Column({ type: 'varchar', nullable: true })
  policeCertUrl: string | null;

  /** Only police-verified partners receive night-time (22:00–06:00) requests */
  @Column({ type: 'boolean', default: false })
  policeVerified: boolean;

  @Column({ type: 'varchar', length: 300, nullable: true })
  kycNote: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  agreementAcceptedAt: Date | null;

  /** UI + voice alert language: en | hi */
  @Column({ type: 'varchar', length: 5, default: 'hi' })
  preferredLanguage: string;

  @Column({ type: 'numeric', precision: 3, scale: 2, default: 0, transformer: numericTransformer })
  rating: number;

  @Column({ type: 'int', default: 0 })
  ratingCount: number;

  @Column({ type: 'int', default: 0 })
  totalJobs: number;

  /** Positive = platform owes mechanic. Negative = mechanic owes commission (cash jobs). */
  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0, transformer: numericTransformer })
  walletBalance: number;
}
