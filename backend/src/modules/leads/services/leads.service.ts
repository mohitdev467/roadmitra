import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { paginate } from '../../../common/dto/pagination.dto';
import { LeadStatus, Role } from '../../../common/enums';
import { MailService } from '../../mail/services/mail.service';
import { User } from '../../users/entities/user.entity';
import { CreateLeadDto, ListLeadsQueryDto } from '../dto/leads.dto';
import { Lead } from '../entities/lead.entity';

@Injectable()
export class LeadsService {
  constructor(
    @InjectRepository(Lead) private readonly repo: Repository<Lead>,
    private readonly dataSource: DataSource,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  async create(dto: CreateLeadDto) {
    const lead = await this.repo.save(this.repo.create(dto));
    const admins = await this.dataSource.getRepository(User).find({ where: { role: Role.SUPER_ADMIN, isActive: true }, select: { email: true } });
    await Promise.all(admins.map((a) => this.mail.sendLeadNotification(a.email, lead, `${this.config.get('frontendUrl')}/admin/leads`)));
    return { success: true, message: 'Thanks! Our fleet team will call you within one working day.' };
  }

  async list(q: ListLeadsQueryDto) {
    const qb = this.repo.createQueryBuilder('l').orderBy('l.createdAt', 'DESC');
    if (q.status) qb.andWhere('l.status = :st', { st: q.status });
    if (q.search) qb.andWhere('(l.company ILIKE :s OR l.name ILIKE :s OR l.city ILIKE :s)', { s: `%${q.search}%` });
    const [items, total] = await qb.skip((q.page - 1) * q.limit).take(q.limit).getManyAndCount();
    return paginate(items, total, q);
  }

  async setStatus(id: string, status: LeadStatus) {
    const res = await this.repo.update(id, { status });
    if (!res.affected) throw new NotFoundException('Lead not found');
    return this.repo.findOne({ where: { id } });
  }
}
