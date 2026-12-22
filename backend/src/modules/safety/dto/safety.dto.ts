import { Transform } from 'class-transformer';
import { IsEnum, IsLatitude, IsLongitude, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { SosStatus } from '../../../common/enums';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RaiseSosDto {
  @IsUUID()
  bookingId: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(0, 500)
  note?: string;

  @IsOptional()
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @IsLongitude()
  lng?: number;
}

export class ResolveSosDto {
  @Transform(trim)
  @IsString()
  @Length(5, 500, { message: 'Add a short resolution note (min 5 characters)' })
  resolutionNote: string;
}

export class ListSosQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(SosStatus)
  status?: SosStatus;
}
