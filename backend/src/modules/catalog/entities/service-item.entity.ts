import { Column, Entity, Index } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { ServiceCategory, VehicleType } from '../../../common/enums';
import { numericTransformer } from '../../../common/transformers/numeric.transformer';

@Entity('service_items')
@Index(['vehicleType', 'isActive'])
export class ServiceItem extends AppBaseEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'enum', enum: VehicleType })
  vehicleType: VehicleType;

  /** EMERGENCY = on-the-spot breakdown help, DOORSTEP = fixed-price scheduled package */
  @Column({ type: 'varchar', length: 40 })
  category: ServiceCategory;

  /** Indicative labour price (EMERGENCY) or fixed package price (DOORSTEP) */
  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  basePrice: number;

  /** Standard rate ceiling — mechanic quotes above this are flagged to the customer */
  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true, transformer: numericTransformer })
  maxPrice: number | null;

  @Column({ type: 'int', default: 30 })
  estimatedMinutes: number;

  /** Icon key used by the frontend (puncture, battery, oil, service, engine, tow, ...) */
  @Column({ type: 'varchar', length: 40, default: 'tool' })
  icon: string;

  @Column({ type: 'simple-array', nullable: true })
  inclusions: string[] | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
