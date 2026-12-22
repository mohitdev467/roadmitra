import { Column, Entity, Index } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { LeadStatus } from '../../../common/enums';

/** B2B fleet enquiries (delivery fleets, cab operators, logistics). */
@Entity('leads')
@Index(['status', 'createdAt'])
export class Lead extends AppBaseEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 150 })
  company: string;

  @Column({ type: 'varchar', length: 160 })
  email: string;

  @Column({ type: 'varchar', length: 15 })
  phone: string;

  @Column({ type: 'varchar', length: 80 })
  city: string;

  @Column({ type: 'int' })
  fleetSize: number;

  @Column({ type: 'simple-array' })
  vehicleTypes: string[];

  @Column({ type: 'varchar', length: 1000, nullable: true })
  message: string | null;

  @Column({ type: 'enum', enum: LeadStatus, default: LeadStatus.NEW })
  status: LeadStatus;
}
