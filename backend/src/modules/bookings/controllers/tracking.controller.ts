import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../../common/decorators';
import { BookingsService } from '../services/bookings.service';

/** Public "share my trip" page for family members — no login, limited data. */
@ApiTags('Public tracking')
@Controller('track')
export class TrackingController {
  constructor(private readonly bookings: BookingsService) {}

  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Get(':token')
  track(@Param('token') token: string) {
    return this.bookings.publicTrack(String(token).slice(0, 40));
  }
}
