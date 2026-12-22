import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BookingStatus, LeadStatus, MembershipStatus } from '../../../common/enums';
import { Lead } from '../../leads/entities/lead.entity';
import { UserMembership } from '../../memberships/entities/user-membership.entity';
import { MembershipsService } from '../../memberships/services/memberships.service';
import { SafetyService } from '../../safety/services/safety.service';
import { WalletService } from '../../wallet/services/wallet.service';
import { Booking } from '../../bookings/entities/booking.entity';
import { Garage } from '../../garages/entities/garage.entity';
import { MechanicProfile } from '../../mechanics/entities/mechanic-profile.entity';
import { MechanicsService } from '../../mechanics/services/mechanics.service';
import { UsersService } from '../../users/services/users.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly users: UsersService,
    private readonly mechanics: MechanicsService,
    private readonly safety: SafetyService,
    private readonly wallet: WalletService,
    private readonly memberships: MembershipsService,
  ) {}

  private bookings() {
    return this.dataSource.getRepository(Booking).createQueryBuilder('b');
  }

  private statusBreakdown(where?: (qb: ReturnType<DashboardService['bookings']>) => void) {
    const qb = this.bookings().select('b.status', 'status').addSelect('COUNT(*)::int', 'count').groupBy('b.status');
    where?.(qb);
    return qb.getRawMany<{ status: BookingStatus; count: number }>();
  }

  private totals(where?: (qb: ReturnType<DashboardService['bookings']>) => void) {
    const qb = this.bookings()
      .select('COUNT(*)::int', 'totalBookings')
      .addSelect(`COALESCE(SUM(b.totalAmount) FILTER (WHERE b.status = 'PAID'), 0)::float`, 'gmv')
      .addSelect(`COALESCE(SUM(b.commissionAmount) FILTER (WHERE b.status = 'PAID'), 0)::float`, 'commission')
      .addSelect(`COALESCE(SUM(b.partnerEarning) FILTER (WHERE b.status = 'PAID'), 0)::float`, 'partnerEarnings')
      .addSelect(`COALESCE(AVG(b.rating), 0)::float`, 'avgRating');
    where?.(qb);
    return qb.getRawOne<{ totalBookings: number; gmv: number; commission: number; partnerEarnings: number; avgRating: number }>();
  }

  private last14Days(where?: (qb: ReturnType<DashboardService['bookings']>) => void) {
    const qb = this.bookings()
      .select(`to_char(date_trunc('day', b.createdAt AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD')`, 'day')
      .addSelect('COUNT(*)::int', 'bookings')
      .addSelect(`COALESCE(SUM(b.totalAmount) FILTER (WHERE b.status = 'PAID'), 0)::float`, 'revenue')
      .where(`b.createdAt > now() - interval '14 days'`)
      .groupBy('day')
      .orderBy('day');
    where?.(qb);
    return qb.getRawMany<{ day: string; bookings: number; revenue: number }>();
  }

  async admin() {
    const [usersByRole, mechanics, garages, statuses, totals, trend, openSos, dues, memberships, newLeads, byType] = await Promise.all([
      this.users.countByRole(),
      this.mechanics.stats(),
      this.dataSource
        .getRepository(Garage)
        .createQueryBuilder('g')
        .select('COUNT(*)::int', 'total')
        .addSelect('COUNT(*) FILTER (WHERE NOT g.isVerified)::int', 'pendingVerification')
        .getRawOne(),
      this.statusBreakdown(),
      this.totals(),
      this.last14Days(),
      this.safety.openCount(),
      this.wallet.dues(),
      this.dataSource
        .getRepository(UserMembership)
        .createQueryBuilder('um')
        .select(`COUNT(*) FILTER (WHERE um.status = 'ACTIVE')::int`, 'active')
        .addSelect(`COALESCE(SUM(um."amountPaid") FILTER (WHERE um.status != 'PENDING'), 0)::float`, 'revenue')
        .getRawOne<{ active: number; revenue: number }>(),
      this.dataSource.getRepository(Lead).count({ where: { status: LeadStatus.NEW } }),
      this.bookings().select('b.type', 'type').addSelect('COUNT(*)::int', 'count').groupBy('b.type').getRawMany<{ type: string; count: number }>(),
    ]);
    return {
      usersByRole,
      mechanics,
      garages,
      statuses,
      totals,
      trend,
      byType,
      safety: { openSos },
      partnerDues: { total: dues.totalDues, blocked: dues.items.filter((d) => d.blocked).length, limit: dues.duesLimit },
      memberships,
      leads: { new: newLeads },
    };
  }

  async owner(ownerId: string) {
    const garages = await this.dataSource.getRepository(Garage).find({ where: { ownerId } });
    const ids = garages.length ? garages.map((g) => g.id) : [null];
    const scope = (qb) => qb.andWhere('b.garageId IN (:...ids)', { ids });
    const [team, statuses, totals, trend] = await Promise.all([
      this.dataSource
        .getRepository(MechanicProfile)
        .createQueryBuilder('m')
        .select('COUNT(*)::int', 'total')
        .addSelect('COUNT(*) FILTER (WHERE m.isOnline)::int', 'online')
        .addSelect('COUNT(*) FILTER (WHERE m.isOnline AND NOT m.isAvailable)::int', 'busy')
        .where('m.garageId IN (:...ids)', { ids })
        .getRawOne(),
      this.statusBreakdown(scope),
      this.totals(scope),
      this.last14Days(scope),
    ]);
    const walletBalance = garages.reduce((s, g) => s + g.walletBalance, 0);
    return { garages: garages.length, team, statuses, totals, trend, walletBalance };
  }

  async mechanic(userId: string) {
    const profile = await this.mechanics.getByUserId(userId);
    const scope = (qb) => qb.andWhere('b.mechanicId = :uid', { uid: userId });
    const [totals, today, trend] = await Promise.all([
      this.totals(scope),
      this.totals((qb) => qb.andWhere('b.mechanicId = :uid', { uid: userId }).andWhere(`b.completedAt >= date_trunc('day', now())`)),
      this.last14Days(scope),
    ]);
    return {
      rating: profile.rating,
      ratingCount: profile.ratingCount,
      totalJobs: profile.totalJobs,
      walletBalance: this.mechanics.settlementBalance(profile),
      walletBlocked: this.wallet.isBlocked(this.mechanics.settlementBalance(profile)),
      duesLimit: this.wallet.duesLimit,
      policeVerified: profile.policeVerified,
      garage: profile.garage,
      totals,
      today,
      trend,
    };
  }

  async customer(userId: string) {
    const scope = (qb) => qb.andWhere('b.customerId = :uid', { uid: userId });
    const [totals, statuses, user, memberships] = await Promise.all([
      this.totals(scope),
      this.statusBreakdown(scope),
      this.users.findById(userId),
      this.memberships.mine(userId),
    ]);
    return {
      totals,
      statuses,
      pendingDues: user.pendingDues,
      activeMemberships: memberships.filter((m) => m.status === MembershipStatus.ACTIVE),
    };
  }
}
