import { Column, Entity, Index } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { VehicleType } from '../../../common/enums';
import { numericTransformer } from '../../../common/transformers/numeric.transformer';

/** Annual Road-Side-Assistance plan, e.g. Bike ₹299/yr with 3 free emergency visits. */
@Entity('membership_plans')
@Index(['vehicleType', 'isActive'])
export class MembershipPlan extends AppBaseEntity {
  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({ type: 'enum', enum: VehicleType })
  vehicleType: VehicleType;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  price: number;

  @Column({ type: 'int', default: 365 })
  validityDays: number;

  /** Emergency visits where visit + convenience fee are waived */
  @Column({ type: 'int', default: 3 })
  freeVisits: number;

  /** Discount on doorstep service packages */
  @Column({ type: 'numeric', precision: 5, scale: 2, default: 0, transformer: numericTransformer })
  serviceDiscountPercent: number;

  @Column({ type: 'simple-array', nullable: true })
  perks: string[] | null;

  @Column({ type: 'boolean', default: false })
  isPopular: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
