import { Column, Entity, Index } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { Role } from '../../../common/enums';
import { numericTransformer } from '../../../common/transformers/numeric.transformer';

@Entity('users')
export class User extends AppBaseEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 160 })
  email: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 15, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', select: false })
  passwordHash: string;

  @Index()
  @Column({ type: 'enum', enum: Role, default: Role.CUSTOMER })
  role: Role;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isEmailVerified: boolean;

  @Column({ type: 'varchar', nullable: true })
  avatarUrl: string | null;

  @Column({ type: 'varchar', nullable: true, select: false })
  refreshTokenHash: string | null;

  @Column({ type: 'varchar', nullable: true, select: false })
  emailVerifyToken: string | null;

  @Column({ type: 'varchar', nullable: true, select: false })
  resetPasswordToken: string | null;

  @Column({ type: 'timestamptz', nullable: true, select: false })
  resetPasswordExpires: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastLoginAt: Date | null;

  /** Cancellation fees owed by a customer, added to their next booking */
  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  pendingDues: number;

  @Column({ type: 'varchar', length: 120, nullable: true })
  emergencyContactName: string | null;

  @Column({ type: 'varchar', length: 15, nullable: true })
  emergencyContactPhone: string | null;
}
