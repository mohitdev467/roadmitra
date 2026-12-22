import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, LessThan, MoreThan, Repository } from 'typeorm';
import { paginate } from '../../../common/dto/pagination.dto';
import { MembershipStatus, VehicleType } from '../../../common/enums';
import { normalizeVehicleNumber } from '../../../common/validation';
import { CreatePlanDto, ListMembershipsQueryDto, ListPlansQueryDto, UpdatePlanDto } from '../dto/memberships.dto';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { UserMembership } from '../entities/user-membership.entity';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class MembershipsService {
  constructor(
    @InjectRepository(MembershipPlan) private readonly plans: Repository<MembershipPlan>,
    @InjectRepository(UserMembership) private readonly memberships: Repository<UserMembership>,
  ) {}

  // ---------------------------------------------------------------- plans

  listPlans(q: ListPlansQueryDto, includeInactive = false) {
    return this.plans.find({
      where: { ...(includeInactive ? {} : { isActive: true }), ...(q.vehicleType ? { vehicleType: q.vehicleType } : {}) },
      order: { vehicleType: 'ASC', price: 'ASC' },
    });
  }

  async findPlan(id: string) {
    const plan = await this.plans.findOne({ where: { id } });
    if (!plan) throw new NotFoundException('Plan not found');
    return plan;
  }

  createPlan(dto: CreatePlanDto) {
    return this.plans.save(this.plans.create(dto));
  }

  async updatePlan(id: string, dto: UpdatePlanDto) {
    await this.findPlan(id);
    await this.plans.update(id, dto);
    return this.findPlan(id);
  }

  // ---------------------------------------------------------------- memberships

  private async expireOld(userId?: string) {
    await this.memberships.update(
      { status: MembershipStatus.ACTIVE, endsAt: LessThan(new Date()), ...(userId ? { userId } : {}) },
      { status: MembershipStatus.EXPIRED },
    );
  }

  async mine(userId: string) {
    await this.expireOld(userId);
    return this.memberships.find({
      where: [
        { userId, status: MembershipStatus.ACTIVE },
        { userId, status: MembershipStatus.EXPIRED },
      ],
      relations: { plan: true },
      order: { createdAt: 'DESC' },
    });
  }

  async list(q: ListMembershipsQueryDto) {
    await this.expireOld();
    const qb = this.memberships
      .createQueryBuilder('um')
      .leftJoinAndSelect('um.plan', 'p')
      .leftJoin('um.user', 'u')
      .addSelect(['u.id', 'u.name', 'u.email', 'u.phone'])
      .where('um.status != :pending', { pending: MembershipStatus.PENDING })
      .orderBy('um.createdAt', 'DESC');
    if (q.status) qb.andWhere('um.status = :st', { st: q.status });
    if (q.search) qb.andWhere('(u.name ILIKE :s OR u.email ILIKE :s OR um.vehicleNumber ILIKE :s)', { s: `%${q.search}%` });
    const [items, total] = await qb.skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    return paginate(items, total, q);
  }

  /** Creates an unpaid membership; it becomes ACTIVE once the payment is verified. */
  async createPending(userId: string, planId: string, vehicleNumber?: string) {
    const plan = await this.findPlan(planId);
    if (!plan.isActive) throw new BadRequestException('This plan is no longer available');
    const running = await this.findActive(userId, plan.vehicleType);
    if (running && running.visitsUsed < running.visitsTotal) {
      throw new ConflictException('You already have an active plan for this vehicle type');
    }
    return this.memberships.save(
      this.memberships.create({
        userId,
        planId,
        vehicleType: plan.vehicleType,
        vehicleNumber: normalizeVehicleNumber(vehicleNumber),
        amountPaid: plan.price,
        visitsTotal: plan.freeVisits,
        serviceDiscountPercent: plan.serviceDiscountPercent,
      }),
    );
  }

  async activate(id: string, m: EntityManager) {
    const repo = m.getRepository(UserMembership);
    const membership = await repo.findOne({ where: { id }, relations: { plan: true } });
    if (!membership) throw new NotFoundException('Membership not found');
    const startsAt = new Date();
    await repo.update(id, {
      status: MembershipStatus.ACTIVE,
      startsAt,
      endsAt: new Date(startsAt.getTime() + membership.plan.validityDays * DAY_MS),
    });
  }

  findActive(userId: string, vehicleType: VehicleType) {
    return this.memberships.findOne({
      where: { userId, vehicleType, status: MembershipStatus.ACTIVE, endsAt: MoreThan(new Date()) },
      relations: { plan: true },
      order: { endsAt: 'DESC' },
    });
  }

  /** Atomically uses one free visit; returns false when none are left. */
  async consumeVisit(id: string, m: EntityManager) {
    const res = await m
      .createQueryBuilder()
      .update(UserMembership)
      .set({ visitsUsed: () => '"visitsUsed" + 1' })
      .where('id = :id AND "visitsUsed" < "visitsTotal"', { id })
      .execute();
    return !!res.affected;
  }

  async refundVisit(id: string, m: EntityManager) {
    await m
      .createQueryBuilder()
      .update(UserMembership)
      .set({ visitsUsed: () => '"visitsUsed" - 1' })
      .where('id = :id AND "visitsUsed" > 0', { id })
      .execute();
  }
}
