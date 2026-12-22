import { Body, Controller, Get, Put } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import { UpsertPricingDto } from '../dto/pricing.dto';
import { PricingService } from '../services/pricing.service';

@ApiTags('Pricing')
@ApiBearerAuth()
@Controller('pricing')
export class PricingController {
  constructor(
    private readonly pricing: PricingService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Get()
  list() {
    return this.pricing.list();
  }

  /** Customer-facing fair-pricing rules shown on the landing page and booking screen. */
  @Public()
  @Get('policy')
  policy() {
    return {
      freeCancelMinutes: this.config.get<number>('policy.freeCancelMinutes'),
      partBillRequiredAbove: this.config.get<number>('policy.partBillRequiredAbove'),
      maxCancellationsPerDay: this.config.get<number>('policy.maxCancellationsPerDay'),
      nightWindow: { from: '22:00', to: '06:00' },
      isNightNow: this.pricing.isNight(),
    };
  }

  @Put()
  @Roles(Role.SUPER_ADMIN)
  upsert(@Body() dto: UpsertPricingDto) {
    return this.pricing.upsert(dto);
  }
}
