import { Column, Entity, Index } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { WalletOwnerType, WalletTxnType } from '../../../common/enums';
import { numericTransformer } from '../../../common/transformers/numeric.transformer';

/** Immutable ledger of every partner wallet movement (earnings, commission dues, top-ups, cancellation payouts). */
@Entity('wallet_transactions')
@Index(['ownerType', 'ownerId', 'createdAt'])
export class WalletTransaction extends AppBaseEntity {
  @Column({ type: 'enum', enum: WalletOwnerType })
  ownerType: WalletOwnerType;

  /** Mechanic user id (MECHANIC) or garage id (GARAGE) */
  @Column({ type: 'uuid' })
  ownerId: string;

  @Column({ type: 'enum', enum: WalletTxnType })
  type: WalletTxnType;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  amount: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  balanceAfter: number;

  @Column({ type: 'varchar', length: 200 })
  reason: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  bookingId: string | null;
}
