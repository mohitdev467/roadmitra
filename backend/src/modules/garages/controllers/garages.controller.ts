import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import { MechanicsService } from '../../mechanics/services/mechanics.service';
import { AddMechanicDto, CreateGarageDto, ListGaragesQueryDto, UpdateGarageDto, VerifyGarageDto } from '../dto/garages.dto';
import { GaragesService } from '../services/garages.service';

@ApiTags('Garages')
@ApiBearerAuth()
@Controller('garages')
export class GaragesController {
  constructor(
    private readonly garages: GaragesService,
    private readonly mechanics: MechanicsService,
  ) {}

  @Get('mine')
  @Roles(Role.GARAGE_OWNER)
  mine(@CurrentUser() user: AuthUser) {
    return this.garages.mine(user.id);
  }

  @Get('mine/live')
  @Roles(Role.GARAGE_OWNER)
  async live(@CurrentUser() user: AuthUser) {
    return this.mechanics.liveLocations(await this.garages.ownerGarageIds(user.id));
  }

  @Post()
  @Roles(Role.GARAGE_OWNER)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateGarageDto) {
    return this.garages.create(user.id, dto);
  }

  @Patch(':id')
  @Roles(Role.GARAGE_OWNER)
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateGarageDto) {
    return this.garages.update(id, user.id, dto);
  }

  @Get(':id/mechanics')
  @Roles(Role.GARAGE_OWNER)
  team(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.garages.team(id, user.id);
  }

  @Post(':id/mechanics')
  @Roles(Role.GARAGE_OWNER)
  addMechanic(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AddMechanicDto) {
    return this.garages.addMechanic(id, user.id, dto);
  }

  @Delete(':id/mechanics/:mechanicUserId')
  @Roles(Role.GARAGE_OWNER)
  removeMechanic(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mechanicUserId', ParseUUIDPipe) mechanicUserId: string,
  ) {
    return this.garages.removeMechanic(id, user.id, mechanicUserId);
  }

  @Get()
  @Roles(Role.SUPER_ADMIN)
  list(@Query() q: ListGaragesQueryDto) {
    return this.garages.list(q);
  }

  @Patch(':id/verify')
  @Roles(Role.SUPER_ADMIN)
  verify(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VerifyGarageDto) {
    return this.garages.verify(id, dto.isVerified);
  }
}
