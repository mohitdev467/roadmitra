import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import {
  ListMechanicsQueryDto,
  LocationDto,
  NearbyQueryDto,
  SetKycDto,
  SetOnlineDto,
  UpdateMechanicProfileDto,
} from '../dto/mechanics.dto';
import { MechanicsService } from '../services/mechanics.service';

@ApiTags('Mechanics')
@ApiBearerAuth()
@Controller('mechanics')
export class MechanicsController {
  constructor(private readonly mechanics: MechanicsService) {}

  @Get('nearby')
  @Roles(Role.CUSTOMER, Role.SUPER_ADMIN)
  nearby(@Query() q: NearbyQueryDto) {
    return this.mechanics.findNearby(q);
  }

  @Get('me')
  @Roles(Role.MECHANIC)
  me(@CurrentUser() user: AuthUser) {
    return this.mechanics.me(user.id);
  }

  @Patch('me')
  @Roles(Role.MECHANIC)
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateMechanicProfileDto) {
    return this.mechanics.updateMyProfile(user.id, dto);
  }

  @Patch('me/online')
  @Roles(Role.MECHANIC)
  setOnline(@CurrentUser() user: AuthUser, @Body() dto: SetOnlineDto) {
    return this.mechanics.setOnline(user.id, dto.isOnline, dto.lat, dto.lng);
  }

  @Patch('me/location')
  @Roles(Role.MECHANIC)
  async location(@CurrentUser() user: AuthUser, @Body() dto: LocationDto) {
    await this.mechanics.updateLocation(user.id, dto.lat, dto.lng);
    return { success: true };
  }

  @Get()
  @Roles(Role.SUPER_ADMIN)
  list(@Query() q: ListMechanicsQueryDto) {
    return this.mechanics.list(q);
  }

  @Get('live')
  @Roles(Role.SUPER_ADMIN)
  live() {
    return this.mechanics.liveLocations();
  }

  @Patch(':id/kyc')
  @Roles(Role.SUPER_ADMIN)
  setKyc(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SetKycDto) {
    return this.mechanics.setKyc(id, dto);
  }
}
