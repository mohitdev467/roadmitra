import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { AuthUser } from '../../../common/decorators';
import { paginate } from '../../../common/dto/pagination.dto';
import { Role, WalletOwnerType, WalletTxnType } from '../../../common/enums';
import { round2 } from '../../../common/utils/geo';
import { Garage } from '../../garages/entities/garage.entity';
import { MechanicProfile } from '../../mechanics/entities/mechanic-profile.entity';
import { WalletQueryDto } from '../dto/wallet.dto';
import { WalletTransaction } from '../entities/wallet-transaction.entity';

export interface WalletRef {
  ownerType: WalletOwnerType;
  ownerId: string;
  name: string;
  balance: number;
}

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(WalletTransaction) private readonly repo: Repository<WalletTransaction>,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  get duesLimit() {
    return this.config.get<number>('policy.partnerDuesLimit');
  }

  isBlocked(balance: number) {
    return balance < -this.duesLimit;
  }

  /** Changes a partner wallet balance and records the ledger entry in the same transaction. */
  async adjust(ownerType: WalletOwnerType, ownerId: string, delta: number, reason: string, bookingId: string | null, m: EntityManager) {
    delta = round2(delta);
    if (!delta) return;
    const isMechanic = ownerType === WalletOwnerType.MECHANIC;
    const repo = m.getRepository<MechanicProfile | Garage>(isMechanic ? MechanicProfile : Garage);
    const where = isMechanic ? { userId: ownerId } : { id: ownerId };
    await repo.increment(where, 'walletBalance', delta);
    const row = await repo.findOne({ where, select: { id: true, walletBalance: true } });
    await m.getRepository(WalletTransaction).save(
      m.getRepository(WalletTransaction).create({
        ownerType,
        ownerId,
        type: delta > 0 ? WalletTxnType.CREDIT : WalletTxnType.DEBIT,
        amount: Math.abs(delta),
        balanceAfter: row.walletBalance,
        reason,
        bookingId,
      }),
    );
  }

  /** The wallet that settles a booking: the garage wallet for garage mechanics, otherwise the mechanic's own. */
  async adjustForBooking(booking: { garageId: string | null; mechanicId: string | null; id: string }, delta: number, reason: string, m: EntityManager) {
    if (booking.garageId) return this.adjust(WalletOwnerType.GARAGE, booking.garageId, delta, reason, booking.id, m);
    if (booking.mechanicId) return this.adjust(WalletOwnerType.MECHANIC, booking.mechanicId, delta, reason, booking.id, m);
  }

  /** Wallets the actor can see and top up. */
  async walletsFor(actor: AuthUser): Promise<{ wallets: WalletRef[]; managedBy?: string }> {
    if (actor.role === Role.MECHANIC) {
      const profile = await this.dataSource
        .getRepository(MechanicProfile)
        .findOne({ where: { userId: actor.id }, relations: { garage: true, user: true } });
      if (!profile) throw new NotFoundException('Mechanic profile not found');
      if (profile.garage) return { wallets: [], managedBy: profile.garage.name };
      return {
        wallets: [{ ownerType: WalletOwnerType.MECHANIC, ownerId: actor.id, name: profile.user.name, balance: profile.walletBalance }],
      };
    }
    if (actor.role === Role.GARAGE_OWNER) {
      const garages = await this.dataSource.getRepository(Garage).find({ where: { ownerId: actor.id }, order: { createdAt: 'ASC' } });
      return {
        wallets: garages.map((g) => ({ ownerType: WalletOwnerType.GARAGE, ownerId: g.id, name: g.name, balance: g.walletBalance })),
      };
    }
    throw new ForbiddenException();
  }

  async assertWalletAccess(actor: AuthUser, ownerId: string) {
    const { wallets } = await this.walletsFor(actor);
    const wallet = wallets.find((w) => w.ownerId === ownerId);
    if (!wallet) throw new ForbiddenException('You cannot access this wallet');
    return wallet;
  }

  async summary(actor: AuthUser, q: WalletQueryDto) {
    const { wallets, managedBy } = await this.walletsFor(actor);
    const selected = q.ownerId ? wallets.find((w) => w.ownerId === q.ownerId) : wallets[0];
    if (q.ownerId && !selected) throw new ForbiddenException('You cannot access this wallet');

    const decorated = wallets.map((w) => ({ ...w, blocked: this.isBlocked(w.balance), dues: w.balance < 0 ? round2(-w.balance) : 0 }));
    if (!selected) {
      return { wallets: decorated, managedBy, duesLimit: this.duesLimit, transactions: paginate([], 0, q) };
    }
    const [items, total] = await this.repo.findAndCount({
      where: { ownerType: selected.ownerType, ownerId: selected.ownerId },
      order: { createdAt: 'DESC' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    });
    return { wallets: decorated, managedBy, duesLimit: this.duesLimit, selectedOwnerId: selected.ownerId, transactions: paginate(items, total, q) };
  }

  /** Admin view: every partner wallet that currently owes the platform. */
  async dues() {
    const [mechanics, garages] = await Promise.all([
      this.dataSource
        .getRepository(MechanicProfile)
        .createQueryBuilder('m')
        .leftJoin('m.user', 'u')
        .select(['m."userId" AS "ownerId"', 'u.name AS name', 'u.phone AS phone', 'm."walletBalance"::float AS balance'])
        .where('m."garageId" IS NULL AND m."walletBalance" < 0')
        .getRawMany(),
      this.dataSource
        .getRepository(Garage)
        .createQueryBuilder('g')
        .select(['g.id AS "ownerId"', 'g.name AS name', 'g.phone AS phone', 'g."walletBalance"::float AS balance'])
        .where('g."walletBalance" < 0')
        .getRawMany(),
    ]);
    const rows = [
      ...mechanics.map((r) => ({ ...r, ownerType: WalletOwnerType.MECHANIC })),
      ...garages.map((r) => ({ ...r, ownerType: WalletOwnerType.GARAGE })),
    ]
      .map((r) => ({ ...r, blocked: this.isBlocked(r.balance) }))
      .sort((a, b) => a.balance - b.balance);
    return { duesLimit: this.duesLimit, totalDues: round2(rows.reduce((s, r) => s - r.balance, 0)), items: rows };
  }
}
