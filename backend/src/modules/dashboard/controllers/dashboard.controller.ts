import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import { DashboardService } from '../services/dashboard.service';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('admin')
  @Roles(Role.SUPER_ADMIN)
  admin() {
    return this.dashboard.admin();
  }

  @Get('owner')
  @Roles(Role.GARAGE_OWNER)
  owner(@CurrentUser() user: AuthUser) {
    return this.dashboard.owner(user.id);
  }

  @Get('mechanic')
  @Roles(Role.MECHANIC)
  mechanic(@CurrentUser() user: AuthUser) {
    return this.dashboard.mechanic(user.id);
  }

  @Get('customer')
  @Roles(Role.CUSTOMER)
  customer(@CurrentUser() user: AuthUser) {
    return this.dashboard.customer(user.id);
  }
}
