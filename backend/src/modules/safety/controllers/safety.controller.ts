import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthUser, CurrentUser, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import { ListSosQueryDto, RaiseSosDto, ResolveSosDto } from '../dto/safety.dto';
import { SafetyService } from '../services/safety.service';

@ApiTags('Safety')
@ApiBearerAuth()
@Controller('safety/sos')
export class SafetyController {
  constructor(private readonly safety: SafetyService) {}

  @Post()
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Roles(Role.CUSTOMER, Role.MECHANIC)
  raise(@CurrentUser() user: AuthUser, @Body() dto: RaiseSosDto) {
    return this.safety.raise(user, dto);
  }

  @Get()
  @Roles(Role.SUPER_ADMIN)
  list(@Query() q: ListSosQueryDto) {
    return this.safety.list(q);
  }

  @Patch(':id/resolve')
  @Roles(Role.SUPER_ADMIN)
  resolve(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ResolveSosDto) {
    return this.safety.resolve(id, dto.resolutionNote);
  }
}
