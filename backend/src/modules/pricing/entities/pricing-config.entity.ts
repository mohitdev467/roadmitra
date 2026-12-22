import { Column, Entity, Index } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { VehicleType } from '../../../common/enums';
import { numericTransformer } from '../../../common/transformers/numeric.transformer';

@Entity('pricing_configs')
export class PricingConfig extends AppBaseEntity {
  @Index({ unique: true })
  @Column({ type: 'enum', enum: VehicleType })
  vehicleType: VehicleType;

  /** Fixed visit + inspection fee */
  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  visitFee: number;

  /** Distance covered inside visit fee */
  @Column({ type: 'numeric', precision: 6, scale: 2, default: 3, transformer: numericTransformer })
  freeKm: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  perKmCharge: number;

  /** Applied on visit fee between 22:00 and 06:00 */
  @Column({ type: 'numeric', precision: 5, scale: 2, default: 0, transformer: numericTransformer })
  nightSurchargePercent: number;

  /** Platform commission on (visit fee + repair quote) */
  @Column({ type: 'numeric', precision: 5, scale: 2, transformer: numericTransformer })
  commissionPercent: number;

  /** Flat convenience fee charged to customer */
  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0, transformer: numericTransformer })
  platformFee: number;

  /** Charged when a customer cancels after the mechanic is already on the way; paid out to the partner */
  @Column({ type: 'numeric', precision: 10, scale: 2, default: 50, transformer: numericTransformer })
  cancellationFee: number;
}
