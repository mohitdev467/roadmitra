import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from '../bookings/entities/booking.entity';
import { ServiceItem } from '../catalog/entities/service-item.entity';
import { MembershipPlan } from '../memberships/entities/membership-plan.entity';
import { PricingConfig } from '../pricing/entities/pricing-config.entity';
import { AssistantController } from './controllers/assistant.controller';
import { AssistantService } from './services/assistant.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PricingConfig, ServiceItem, MembershipPlan, Booking]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('jwt.accessSecret'),
      }),
    }),
  ],
  controllers: [AssistantController],
  providers: [AssistantService],
})
export class AssistantModule {}
