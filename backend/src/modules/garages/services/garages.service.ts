import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Brackets, DataSource, Repository } from 'typeorm';
import { paginate } from '../../../common/dto/pagination.dto';
import { KycStatus, Role } from '../../../common/enums';
import { MailService } from '../../mail/services/mail.service';
import { MechanicProfile } from '../../mechanics/entities/mechanic-profile.entity';
import { MechanicsService } from '../../mechanics/services/mechanics.service';
import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/services/users.service';
import { Garage } from '../entities/garage.entity';
import { AddMechanicDto, CreateGarageDto, ListGaragesQueryDto, UpdateGarageDto } from '../dto/garages.dto';

@Injectable()
export class GaragesService {
  constructor(
    @InjectRepository(Garage) private readonly repo: Repository<Garage>,
    private readonly dataSource: DataSource,
    private readonly users: UsersService,
    private readonly mechanics: MechanicsService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  create(ownerId: string, dto: CreateGarageDto) {
    return this.repo.save(this.repo.create({ ...dto, ownerId }));
  }

  mine(ownerId: string) {
    return this.repo.find({ where: { ownerId }, order: { createdAt: 'ASC' } });
  }

  async ownerGarageIds(ownerId: string) {
    const garages = await this.repo.find({ where: { ownerId }, select: { id: true } });
    return garages.map((g) => g.id);
  }

  async findById(id: string) {
    const garage = await this.repo.findOne({ where: { id }, relations: { owner: true } });
    if (!garage) throw new NotFoundException('Garage not found');
    return garage;
  }

  async assertOwner(garageId: string, ownerId: string) {
    const garage = await this.findById(garageId);
    if (garage.ownerId !== ownerId) throw new ForbiddenException('This garage does not belong to you');
    return garage;
  }

  async update(id: string, ownerId: string, dto: UpdateGarageDto) {
    await this.assertOwner(id, ownerId);
    await this.repo.update(id, dto);
    return this.findById(id);
  }

  async list(q: ListGaragesQueryDto) {
    const qb = this.repo.createQueryBuilder('g').leftJoinAndSelect('g.owner', 'o').orderBy('g.createdAt', 'DESC');
    if (q.isVerified !== undefined) qb.andWhere('g.isVerified = :v', { v: q.isVerified });
    if (q.search) {
      qb.andWhere(
        new Brackets((w) => w.where('g.name ILIKE :s', { s: `%${q.search}%` }).orWhere('g.city ILIKE :s').orWhere('o.name ILIKE :s')),
      );
    }
    const [items, total] = await qb.skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    return paginate(items, total, q);
  }

  async verify(id: string, isVerified: boolean) {
    await this.findById(id);
    await this.repo.update(id, { isVerified });
    return this.findById(id);
  }

  async team(garageId: string, ownerId: string) {
    await this.assertOwner(garageId, ownerId);
    return this.mechanics.findByGarage(garageId);
  }

  async addMechanic(garageId: string, ownerId: string, dto: AddMechanicDto) {
    const garage = await this.assertOwner(garageId, ownerId);
    await this.users.assertUnique(dto.email, dto.phone);
    const passwordHash = await bcrypt.hash(dto.password, 12);

    const profile = await this.dataSource.transaction(async (manager) => {
      const user = await manager.getRepository(User).save(
        manager.getRepository(User).create({
          name: dto.name,
          email: dto.email,
          phone: dto.phone,
          passwordHash,
          role: Role.MECHANIC,
          isEmailVerified: true,
        }),
      );
      return this.mechanics.createProfile(
        {
          userId: user.id,
          garageId: garage.id,
          vehicleTypes: dto.vehicleTypes,
          skills: dto.skills ?? [],
          experienceYears: dto.experienceYears ?? 0,
          kycStatus: garage.isVerified ? KycStatus.APPROVED : KycStatus.PENDING,
        },
        manager,
      );
    });

    await this.mail.sendMechanicInvite(
      dto.email,
      dto.name,
      garage.name,
      dto.password,
      `${this.config.get('frontendUrl')}/login`,
    );
    return profile;
  }

  async removeMechanic(garageId: string, ownerId: string, mechanicUserId: string) {
    await this.assertOwner(garageId, ownerId);
    const result = await this.dataSource
      .getRepository(MechanicProfile)
      .update({ userId: mechanicUserId, garageId }, { garageId: null, isOnline: false });
    if (!result.affected) throw new NotFoundException('Mechanic is not part of this garage');
    return { success: true };
  }

  async assertMechanicInOwnerGarages(mechanicUserId: string, ownerId: string) {
    const profile = await this.mechanics.getByUserId(mechanicUserId);
    if (!profile.garage || profile.garage.ownerId !== ownerId) {
      throw new ForbiddenException('Mechanic does not belong to your garage');
    }
    return profile;
  }
}
