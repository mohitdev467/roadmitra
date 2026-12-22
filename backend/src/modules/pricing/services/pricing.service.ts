import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VehicleType } from '../../../common/enums';
import { round2 } from '../../../common/utils/geo';
import { UpsertPricingDto } from '../dto/pricing.dto';
import { PricingConfig } from '../entities/pricing-config.entity';

export interface PriceEstimate {
  visitFee: number;
  platformFee: number;
  servicePrice: number;
  nightSurcharge: number;
  commissionPercent: number;
  estimatedTotal: number;
}

export interface SettlementInput {
  visitFee: number;
  quoteAmount: number;
  platformFee: number;
  commissionPercent: number;
  previousDues?: number;
  membershipDiscount?: number;
}

export interface Settlement {
  totalAmount: number;
  commissionAmount: number;
  partnerEarning: number;
}

@Injectable()
export class PricingService {
  constructor(@InjectRepository(PricingConfig) private readonly repo: Repository<PricingConfig>) {}

  list() {
    return this.repo.find({ order: { vehicleType: 'ASC' } });
  }

  async getConfig(vehicleType: VehicleType): Promise<PricingConfig> {
    const config = await this.repo.findOne({ where: { vehicleType } });
    if (!config) throw new NotFoundException(`Pricing not configured for ${vehicleType}`);
    return config;
  }

  async upsert(dto: UpsertPricingDto) {
    const existing = await this.repo.findOne({ where: { vehicleType: dto.vehicleType } });
    return this.repo.save(this.repo.create({ ...existing, ...dto }));
  }

  /** Night window: 22:00 – 06:00 IST */
  isNight(at = new Date()) {
    const istHour = new Date(at.getTime() + 330 * 60 * 1000).getUTCHours();
    return istHour >= 22 || istHour < 6;
  }

  estimateWithConfig(config: PricingConfig, distanceKm: number, servicePrice = 0, at = new Date()): PriceEstimate {
    const extraKm = Math.max(0, distanceKm - config.freeKm);
    const baseVisit = config.visitFee + extraKm * config.perKmCharge;
    const nightSurcharge = this.isNight(at) ? (baseVisit * config.nightSurchargePercent) / 100 : 0;
    const visitFee = round2(baseVisit + nightSurcharge);
    return {
      visitFee,
      platformFee: config.platformFee,
      servicePrice,
      nightSurcharge: round2(nightSurcharge),
      commissionPercent: config.commissionPercent,
      estimatedTotal: round2(visitFee + config.platformFee + servicePrice),
    };
  }

  async estimate(vehicleType: VehicleType, distanceKm: number, servicePrice = 0) {
    return this.estimateWithConfig(await this.getConfig(vehicleType), distanceKm, servicePrice);
  }

  /**
   * Customer pays: visit + repair quote + convenience fee + earlier dues − membership waiver.
   * Partner earns: (visit + quote) − commission%. A membership waiver is funded by the platform,
   * so the partner's earning never drops because the customer holds a plan.
   * Platform keeps whatever is left: commissionAmount = total − partner earning.
   */
  settle(input: SettlementInput): Settlement {
    const serviceAmount = input.visitFee + input.quoteAmount;
    const partnerEarning = round2(serviceAmount - (serviceAmount * input.commissionPercent) / 100);
    const totalAmount = round2(
      Math.max(0, serviceAmount + input.platformFee + (input.previousDues ?? 0) - (input.membershipDiscount ?? 0)),
    );
    return { totalAmount, commissionAmount: round2(totalAmount - partnerEarning), partnerEarning };
  }
}
