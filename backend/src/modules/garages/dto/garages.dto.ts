import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { VehicleType } from '../../../common/enums';
import { INDIAN_PHONE_REGEX } from '../../users/dto/users.dto';
import { PASSWORD_REGEX, PASSWORD_MESSAGE } from '../../auth/dto/auth.dto';

export class CreateGarageDto {
  @IsString()
  @Length(2, 150)
  name: string;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string;

  @Matches(INDIAN_PHONE_REGEX, { message: 'Enter a valid 10 digit Indian mobile number' })
  phone: string;

  @IsString()
  @Length(5, 300)
  address: string;

  @IsString()
  @Length(2, 80)
  city: string;

  @IsLatitude()
  latitude: number;

  @IsLongitude()
  longitude: number;

  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(VehicleType, { each: true })
  vehicleTypes: VehicleType[];

  @IsOptional()
  @Matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, { message: 'Invalid GSTIN' })
  gstNumber?: string;
}

export class UpdateGarageDto extends PartialType(CreateGarageDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class AddMechanicDto {
  @IsString()
  @Length(2, 120)
  name: string;

  @IsEmail()
  @Transform(({ value }) => String(value).toLowerCase().trim())
  email: string;

  @Matches(INDIAN_PHONE_REGEX, { message: 'Enter a valid 10 digit Indian mobile number' })
  phone: string;

  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  password: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(VehicleType, { each: true })
  vehicleTypes: VehicleType[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  experienceYears?: number;
}

export class ListGaragesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isVerified?: boolean;
}

export class VerifyGarageDto {
  @IsBoolean()
  isVerified: boolean;
}
