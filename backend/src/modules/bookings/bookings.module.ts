import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module';
import { GaragesModule } from '../garages/garages.module';
import { MechanicsModule } from '../mechanics/mechanics.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { PricingModule } from '../pricing/pricing.module';
import { BookingsController } from './controllers/bookings.controller';
import { TrackingController } from './controllers/tracking.controller';
import { Booking } from './entities/booking.entity';
import { BookingDemoService } from './services/booking-demo.service';
import { BookingDispatchService } from './services/booking-dispatch.service';
import { BookingSchedulerService } from './services/booking-scheduler.service';
import { BookingsService } from './services/bookings.service';

@Module({
  imports: [TypeOrmModule.forFeature([Booking]), PricingModule, CatalogModule, MechanicsModule, GaragesModule, MembershipsModule],
  controllers: [BookingsController, TrackingController],
  providers: [BookingsService, BookingDispatchService, BookingSchedulerService, BookingDemoService],
  exports: [BookingsService],
})
export class BookingsModule {}
