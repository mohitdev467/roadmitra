import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import { CreateLeadDto, ListLeadsQueryDto, UpdateLeadDto } from '../dto/leads.dto';
import { LeadsService } from '../services/leads.service';

@ApiTags('Fleet leads')
@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post()
  create(@Body() dto: CreateLeadDto) {
    return this.leads.create(dto);
  }

  @ApiBearerAuth()
  @Get()
  @Roles(Role.SUPER_ADMIN)
  list(@Query() q: ListLeadsQueryDto) {
    return this.leads.list(q);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @Roles(Role.SUPER_ADMIN)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLeadDto) {
    return this.leads.setStatus(id, dto.status);
  }
}
