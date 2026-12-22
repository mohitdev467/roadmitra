import { PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { ServiceCategory, VehicleType } from '../../../common/enums';

export const SERVICE_ICONS = ['puncture', 'battery', 'oil', 'service', 'engine', 'tow', 'fuel', 'key', 'chain', 'wash', 'ac', 'brake', 'tool'];

export class CreateServiceItemDto {
  @IsString()
  @Length(2, 120)
  name: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  description?: string;

  @IsEnum(VehicleType)
  vehicleType: VehicleType;

  @IsEnum(ServiceCategory)
  category: ServiceCategory;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100000)
  basePrice: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200000)
  maxPrice?: number | null;

  @IsInt()
  @Min(5)
  @Max(600)
  estimatedMinutes: number;

  @IsOptional()
  @IsIn(SERVICE_ICONS)
  icon?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @Length(2, 80, { each: true })
  inclusions?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateServiceItemDto extends PartialType(CreateServiceItemDto) {}

export class ListServicesQueryDto {
  @IsOptional()
  @IsEnum(VehicleType)
  vehicleType?: VehicleType;

  @IsOptional()
  @IsEnum(ServiceCategory)
  category?: ServiceCategory;
}
