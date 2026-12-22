import { Module } from '@nestjs/common';
import { MechanicsModule } from '../mechanics/mechanics.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { SafetyModule } from '../safety/safety.module';
import { UsersModule } from '../users/users.module';
import { DashboardController } from './controllers/dashboard.controller';
import { DashboardService } from './services/dashboard.service';

@Module({
  imports: [UsersModule, MechanicsModule, SafetyModule, MembershipsModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
