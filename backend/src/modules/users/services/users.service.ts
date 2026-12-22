import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { paginate } from '../../../common/dto/pagination.dto';
import { User } from '../entities/user.entity';
import { ListUsersQueryDto, UpdateProfileDto } from '../dto/users.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  async findById(id: string): Promise<User> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  findByEmailWithSecrets(email: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect(['u.passwordHash', 'u.refreshTokenHash'])
      .where('LOWER(u.email) = LOWER(:email)', { email })
      .getOne();
  }

  findByIdWithSecrets(id: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect(['u.passwordHash', 'u.refreshTokenHash'])
      .where('u.id = :id', { id })
      .getOne();
  }

  async assertUnique(email: string, phone?: string) {
    const qb = this.repo.createQueryBuilder('u').where('LOWER(u.email) = LOWER(:email)', { email });
    if (phone) qb.orWhere('u.phone = :phone', { phone });
    const existing = await qb.getOne();
    if (existing) throw new ConflictException('An account with this email or phone already exists');
  }

  create(data: Partial<User>) {
    return this.repo.save(this.repo.create(data));
  }

  update(id: string, data: Partial<User>) {
    return this.repo.update(id, data);
  }

  findOneBy(where: Partial<Record<keyof User, any>>) {
    return this.repo.findOne({ where });
  }

  async updateProfile(id: string, dto: UpdateProfileDto) {
    if (dto.phone) {
      const clash = await this.repo.findOne({ where: { phone: dto.phone } });
      if (clash && clash.id !== id) throw new ConflictException('Phone already in use');
    }
    await this.repo.update(id, dto);
    return this.findById(id);
  }

  async list(q: ListUsersQueryDto) {
    const qb = this.repo.createQueryBuilder('u').orderBy('u.createdAt', 'DESC');
    if (q.role) qb.andWhere('u.role = :role', { role: q.role });
    if (q.search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('u.name ILIKE :s', { s: `%${q.search}%` })
            .orWhere('u.email ILIKE :s')
            .orWhere('u.phone ILIKE :s'),
        ),
      );
    }
    const [items, total] = await qb.skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    return paginate(items, total, q);
  }

  async setActive(id: string, isActive: boolean) {
    await this.findById(id);
    await this.repo.update(id, { isActive, ...(isActive ? {} : { refreshTokenHash: null }) });
    return this.findById(id);
  }

  countByRole() {
    return this.repo
      .createQueryBuilder('u')
      .select('u.role', 'role')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('u.role')
      .getRawMany<{ role: string; count: number }>();
  }
}
