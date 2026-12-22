import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SafetyController } from './controllers/safety.controller';
import { SosAlert } from './entities/sos-alert.entity';
import { SafetyService } from './services/safety.service';

@Module({
  imports: [TypeOrmModule.forFeature([SosAlert])],
  controllers: [SafetyController],
  providers: [SafetyService],
  exports: [SafetyService],
})
export class SafetyModule {}
