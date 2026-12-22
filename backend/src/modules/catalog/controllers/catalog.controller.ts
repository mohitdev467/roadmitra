import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import { CreateServiceItemDto, ListServicesQueryDto, UpdateServiceItemDto } from '../dto/catalog.dto';
import { CatalogService } from '../services/catalog.service';

@ApiTags('Service Catalog')
@ApiBearerAuth()
@Controller('services')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @Get()
  list(@Query() q: ListServicesQueryDto) {
    return this.catalog.list(q);
  }

  @Get('all')
  @Roles(Role.SUPER_ADMIN)
  listAll(@Query() q: ListServicesQueryDto) {
    return this.catalog.list(q, true);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN)
  create(@Body() dto: CreateServiceItemDto) {
    return this.catalog.create(dto);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateServiceItemDto) {
    return this.catalog.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.remove(id);
  }
}
