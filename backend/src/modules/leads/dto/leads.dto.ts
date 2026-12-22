import { Transform } from 'class-transformer';
import { ArrayMinSize, IsArray, IsEmail, IsEnum, IsInt, IsOptional, IsString, Length, Matches, Max, Min } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { LeadStatus, VehicleType } from '../../../common/enums';
import { INDIAN_PHONE_MESSAGE, INDIAN_PHONE_REGEX, NAME_MESSAGE, NAME_REGEX } from '../../../common/validation';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value);

export class CreateLeadDto {
  @Transform(trim)
  @Matches(NAME_REGEX, { message: NAME_MESSAGE })
  name: string;

  @Transform(trim)
  @IsString()
  @Length(2, 150)
  company: string;

  @IsEmail({}, { message: 'Enter a valid work email' })
  @Transform(({ value }) => String(value ?? '').toLowerCase().trim())
  email: string;

  @Matches(INDIAN_PHONE_REGEX, { message: INDIAN_PHONE_MESSAGE })
  phone: string;

  @Transform(trim)
  @IsString()
  @Length(2, 80)
  city: string;

  @IsInt()
  @Min(5, { message: 'Fleet plans start at 5 vehicles' })
  @Max(100000)
  fleetSize: number;

  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(VehicleType, { each: true })
  vehicleTypes: VehicleType[];

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(0, 1000)
  message?: string;
}

export class UpdateLeadDto {
  @IsEnum(LeadStatus)
  status: LeadStatus;
}

export class ListLeadsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;
}
