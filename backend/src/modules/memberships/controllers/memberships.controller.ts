import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Public, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import { CreatePlanDto, ListMembershipsQueryDto, ListPlansQueryDto, UpdatePlanDto } from '../dto/memberships.dto';
import { MembershipsService } from '../services/memberships.service';

@ApiTags('Memberships')
@Controller('memberships')
export class MembershipsController {
  constructor(private readonly memberships: MembershipsService) {}

  @Public()
  @Get('plans')
  plans(@Query() q: ListPlansQueryDto) {
    return this.memberships.listPlans(q);
  }

  @ApiBearerAuth()
  @Get('plans/all')
  @Roles(Role.SUPER_ADMIN)
  allPlans(@Query() q: ListPlansQueryDto) {
    return this.memberships.listPlans(q, true);
  }

  @ApiBearerAuth()
  @Post('plans')
  @Roles(Role.SUPER_ADMIN)
  createPlan(@Body() dto: CreatePlanDto) {
    return this.memberships.createPlan(dto);
  }

  @ApiBearerAuth()
  @Patch('plans/:id')
  @Roles(Role.SUPER_ADMIN)
  updatePlan(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePlanDto) {
    return this.memberships.updatePlan(id, dto);
  }

  @ApiBearerAuth()
  @Get('mine')
  @Roles(Role.CUSTOMER)
  mine(@CurrentUser() user: AuthUser) {
    return this.memberships.mine(user.id);
  }

  @ApiBearerAuth()
  @Get()
  @Roles(Role.SUPER_ADMIN)
  list(@Query() q: ListMembershipsQueryDto) {
    return this.memberships.list(q);
  }
}
