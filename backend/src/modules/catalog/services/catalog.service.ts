import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CreateServiceItemDto, ListServicesQueryDto, UpdateServiceItemDto } from '../dto/catalog.dto';
import { ServiceItem } from '../entities/service-item.entity';

@Injectable()
export class CatalogService {
  constructor(@InjectRepository(ServiceItem) private readonly repo: Repository<ServiceItem>) {}

  list(q: ListServicesQueryDto, includeInactive = false) {
    const qb = this.repo
      .createQueryBuilder('s')
      .orderBy('s.vehicleType')
      .addOrderBy('s.category')
      .addOrderBy('s.basePrice');
    if (!includeInactive) qb.andWhere('s.isActive = true');
    if (q.vehicleType) qb.andWhere('s.vehicleType = :vt', { vt: q.vehicleType });
    if (q.category) qb.andWhere('s.category = :c', { c: q.category });
    return qb.getMany();
  }

  async findById(id: string) {
    const item = await this.repo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Service not found');
    return item;
  }

  findByIds(ids: string[]) {
    return ids.length ? this.repo.find({ where: { id: In(ids) } }) : Promise.resolve([]);
  }

  /** Price above which a mechanic's quote line is flagged as "above standard rate". */
  standardMax(item: ServiceItem) {
    return item.maxPrice ?? Math.round(item.basePrice * 1.5);
  }

  create(dto: CreateServiceItemDto) {
    this.assertPriceRange(dto.basePrice, dto.maxPrice);
    return this.repo.save(this.repo.create(dto));
  }

  async update(id: string, dto: UpdateServiceItemDto) {
    const current = await this.findById(id);
    this.assertPriceRange(dto.basePrice ?? current.basePrice, dto.maxPrice === undefined ? current.maxPrice : dto.maxPrice);
    await this.repo.update(id, dto);
    return this.findById(id);
  }

  async remove(id: string) {
    await this.findById(id);
    await this.repo.update(id, { isActive: false });
    return { success: true };
  }

  private assertPriceRange(basePrice: number, maxPrice?: number | null) {
    if (maxPrice !== undefined && maxPrice !== null && maxPrice < basePrice) {
      throw new BadRequestException('Standard max price cannot be lower than the base price');
    }
  }
}
