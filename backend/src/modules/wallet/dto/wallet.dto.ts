import { IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class WalletQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  ownerId?: string;
}
