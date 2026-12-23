import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, EntityManager, Repository } from 'typeorm';
import { paginate } from '../../../common/dto/pagination.dto';
import { KycStatus, VehicleType } from '../../../common/enums';
import { boundingBox, haversineSql, round2 } from '../../../common/utils/geo';
import { PricingService } from '../../pricing/services/pricing.service';
import { WalletService } from '../../wallet/services/wallet.service';
import { ListMechanicsQueryDto, NearbyQueryDto, SetKycDto, UpdateMechanicProfileDto } from '../dto/mechanics.dto';
import { MechanicProfile } from '../entities/mechanic-profile.entity';

const KYC_DOC_FIELDS = ['aadhaarLast4', 'drivingLicenseNo', 'aadhaarDocUrl', 'licenseDocUrl', 'policeCertUrl'] as const;

@Injectable()
export class MechanicsService {
  constructor(
    @InjectRepository(MechanicProfile) private readonly repo: Repository<MechanicProfile>,
    private readonly pricing: PricingService,
    private readonly wallet: WalletService,
    private readonly config: ConfigService,
  ) {}

  createProfile(data: Partial<MechanicProfile>, manager?: EntityManager) {
    const repo = manager ? manager.getRepository(MechanicProfile) : this.repo;
    return repo.save(repo.create({ vehicleTypes: [VehicleType.BIKE], ...data }));
  }

  async getByUserId(userId: string) {
    const profile = await this.repo.findOne({ where: { userId }, relations: { garage: true, user: true } });
    if (!profile) throw new NotFoundException('Mechanic profile not found');
    return profile;
  }

  /** Profile plus the settlement wallet state the mechanic app needs. */
  async me(userId: string) {
    const profile = await this.getByUserId(userId);
    const balance = this.settlementBalance(profile);
    return {
      ...profile,
      settlementBalance: balance,
      walletBlocked: this.wallet.isBlocked(balance),
      duesLimit: this.wallet.duesLimit,
    };
  }

  settlementBalance(profile: MechanicProfile) {
    return profile.garage ? profile.garage.walletBalance : profile.walletBalance;
  }

  assertCanTakeJobs(profile: MechanicProfile) {
    if (profile.kycStatus !== KycStatus.APPROVED) {
      throw new BadRequestException('Your KYC is not approved yet. You can take jobs once it is approved.');
    }
    if (this.wallet.isBlocked(this.settlementBalance(profile))) {
      throw new BadRequestException(
        profile.garage
          ? `${profile.garage.name} has pending commission dues above ₹${this.wallet.duesLimit}. Ask your garage owner to clear them.`
          : `Pending commission dues are above ₹${this.wallet.duesLimit}. Clear them from your wallet to take new jobs.`,
      );
    }
  }

  async updateMyProfile(userId: string, dto: UpdateMechanicProfileDto) {
    const profile = await this.getByUserId(userId);
    const kycChanged = KYC_DOC_FIELDS.some((f) => dto[f] !== undefined && dto[f] !== profile[f]);
    await this.repo.update(profile.id, {
      ...dto,
      // Re-submitting documents after a rejection puts the profile back in the review queue.
      ...(kycChanged && profile.kycStatus === KycStatus.REJECTED ? { kycStatus: KycStatus.PENDING, kycNote: null } : {}),
      ...(dto.policeCertUrl && dto.policeCertUrl !== profile.policeCertUrl ? { policeVerified: false } : {}),
    });
    return this.me(userId);
  }

  async setOnline(userId: string, isOnline: boolean, lat?: number, lng?: number) {
    const profile = await this.getByUserId(userId);
    if (isOnline) this.assertCanTakeJobs(profile);
    if (isOnline && (lat === undefined || lng === undefined) && profile.latitude === null) {
      throw new BadRequestException('Location is required to go online');
    }
    await this.repo.update(profile.id, {
      isOnline,
      ...(lat !== undefined && lng !== undefined ? { latitude: lat, longitude: lng, lastLocationAt: new Date() } : {}),
    });
    return this.me(userId);
  }

  async updateLocation(userId: string, lat: number, lng: number) {
    await this.repo.update({ userId }, { latitude: lat, longitude: lng, lastLocationAt: new Date() });
  }

  setAvailability(userId: string, isAvailable: boolean, manager?: EntityManager) {
    const repo = manager ? manager.getRepository(MechanicProfile) : this.repo;
    return repo.update({ userId }, { isAvailable });
  }

  /**
   * Online, KYC-approved, free mechanics with dues under the limit, sorted by distance.
   * At night only police-verified partners are matched. Without an explicit radius the
   * search widens step by step (5 → 10 → 20 km) until someone is found.
   */
  async findNearby(q: NearbyQueryDto & { excludeIds?: string[] }) {
    const base = this.config.get<number>('dispatch.radiusKm');
    const max = this.config.get<number>('dispatch.maxRadiusKm');
    const radii = q.radiusKm ? [q.radiusKm] : [...new Set([base, Math.min(base * 2, max), max])];
    const config = await this.pricing.getConfig(q.vehicleType);
    const night = this.pricing.isNight();

    for (const radius of radii) {
      const box = boundingBox(q.lat, q.lng, radius);
      const distanceExpr = haversineSql('m.latitude', 'm.longitude');
      const qb = this.repo
        .createQueryBuilder('m')
        .leftJoinAndSelect('m.user', 'u')
        .leftJoinAndSelect('m.garage', 'g')
        .addSelect(distanceExpr, 'distance_km')
        .where('m.isOnline = true AND m.isAvailable = true AND m.kycStatus = :kyc', { kyc: KycStatus.APPROVED })
        .andWhere('u.isActive = true')
        .andWhere(`(',' || m.vehicleTypes || ',') LIKE :vt`, { vt: `%,${q.vehicleType},%` })
        .andWhere('(CASE WHEN m.garageId IS NULL THEN m.walletBalance ELSE g.walletBalance END) >= :minBalance', {
          minBalance: -this.wallet.duesLimit,
        })
        .andWhere('m.latitude BETWEEN :minLat AND :maxLat AND m.longitude BETWEEN :minLng AND :maxLng', box)
        .andWhere(`${distanceExpr} <= :radius`, { radius })
        .setParameters({ lat: q.lat, lng: q.lng })
        .orderBy('distance_km', 'ASC')
        .limit(30);
      if (night) qb.andWhere('m.policeVerified = true');
      if (q.excludeIds?.length) qb.andWhere('m.userId NOT IN (:...excludeIds)', { excludeIds: q.excludeIds });

      const { entities, raw } = await qb.getRawAndEntities();
      if (!entities.length && radius !== radii[radii.length - 1]) continue;

      return entities.map((m, i) => {
        const distanceKm = round2(parseFloat(raw[i].distance_km));
        return {
          mechanicId: m.userId,
          name: m.user.name,
          avatarUrl: m.user.avatarUrl,
          rating: m.rating,
          ratingCount: m.ratingCount,
          totalJobs: m.totalJobs,
          experienceYears: m.experienceYears,
          skills: m.skills ?? [],
          vehicleTypes: m.vehicleTypes,
          policeVerified: m.policeVerified,
          garage: m.garage ? { id: m.garage.id, name: m.garage.name, isVerified: m.garage.isVerified } : null,
          latitude: m.latitude,
          longitude: m.longitude,
          distanceKm,
          searchRadiusKm: radius,
          etaMinutes: Math.max(5, Math.round((distanceKm / (distanceKm > 15 ? 50 : 22)) * 60)),
          pricing: this.pricing.estimateWithConfig(config, distanceKm),
        };
      });
    }
    return [];
  }

  async list(q: ListMechanicsQueryDto, garageIds?: string[]) {
    const qb = this.repo
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.user', 'u')
      .leftJoinAndSelect('m.garage', 'g')
      .orderBy('m.createdAt', 'DESC');
    if (garageIds) qb.andWhere('m.garageId IN (:...garageIds)', { garageIds: garageIds.length ? garageIds : [null] });
    if (q.kycStatus) qb.andWhere('m.kycStatus = :k', { k: q.kycStatus });
    if (q.search) {
      qb.andWhere(
        new Brackets((w) => w.where('u.name ILIKE :s', { s: `%${q.search}%` }).orWhere('u.email ILIKE :s').orWhere('u.phone ILIKE :s')),
      );
    }
    const [items, total] = await qb.skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    return paginate(items, total, q);
  }

  async setKyc(id: string, dto: SetKycDto) {
    const profile = await this.repo.findOne({ where: { id } });
    if (!profile) throw new NotFoundException('Mechanic not found');
    await this.repo.update(id, {
      kycStatus: dto.kycStatus,
      kycNote: dto.kycStatus === KycStatus.REJECTED ? dto.kycNote : null,
      ...(dto.policeVerified !== undefined ? { policeVerified: dto.policeVerified } : {}),
      ...(dto.kycStatus !== KycStatus.APPROVED ? { isOnline: false } : {}),
    });
    return this.repo.findOne({ where: { id }, relations: { user: true, garage: true } });
  }

  async recordJob(userId: string, manager: EntityManager) {
    await manager.getRepository(MechanicProfile).increment({ userId }, 'totalJobs', 1);
  }

  async addRating(userId: string, rating: number) {
    const profile = await this.getByUserId(userId);
    const count = profile.ratingCount + 1;
    const avg = round2((profile.rating * profile.ratingCount + rating) / count);
    await this.repo.update(profile.id, { rating: avg, ratingCount: count });
  }

  findByGarage(garageId: string) {
    return this.repo.find({ where: { garageId }, relations: { user: true }, order: { createdAt: 'DESC' } });
  }

  async stats() {
    return this.repo
      .createQueryBuilder('m')
      .select('COUNT(*)::int', 'total')
      .addSelect('COUNT(*) FILTER (WHERE m.isOnline)::int', 'online')
      .addSelect(`COUNT(*) FILTER (WHERE m.kycStatus = 'PENDING')::int`, 'pendingKyc')
      .getRawOne<{ total: number; online: number; pendingKyc: number }>();
  }

  /** Live positions for admin / garage-owner maps */
  liveLocations(garageIds?: string[]) {
    const qb = this.repo
      .createQueryBuilder('m')
      .leftJoin('m.user', 'u')
      .select(['m.userId', 'm.latitude', 'm.longitude', 'm.isAvailable', 'm.lastLocationAt', 'm.garageId', 'u.name'])
      .where('m.isOnline = true AND m.latitude IS NOT NULL');
    if (garageIds) qb.andWhere('m.garageId IN (:...garageIds)', { garageIds: garageIds.length ? garageIds : [null] });
    return qb.getMany();
  }
}
