import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PricingModule } from '../pricing/pricing.module';
import { MechanicProfile } from './entities/mechanic-profile.entity';
import { MechanicsController } from './controllers/mechanics.controller';
import { MechanicsService } from './services/mechanics.service';

@Module({
  imports: [TypeOrmModule.forFeature([MechanicProfile]), PricingModule],
  controllers: [MechanicsController],
  providers: [MechanicsService],
  exports: [MechanicsService],
})
export class MechanicsModule {}
