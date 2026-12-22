import { PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { MembershipStatus, VehicleType } from '../../../common/enums';
import { VEHICLE_NUMBER_REGEX, VEHICLE_NUMBER_MESSAGE } from '../../../common/validation';

export class CreatePlanDto {
  @IsString()
  @Length(3, 80)
  name: string;

  @IsEnum(VehicleType)
  vehicleType: VehicleType;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(100000)
  price: number;

  @IsInt()
  @Min(30)
  @Max(730)
  validityDays: number;

  @IsInt()
  @Min(1)
  @Max(20)
  freeVisits: number;

  @IsNumber()
  @Min(0)
  @Max(50)
  serviceDiscountPercent: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(2, 120, { each: true })
  perks?: string[];

  @IsOptional()
  @IsBoolean()
  isPopular?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdatePlanDto extends PartialType(CreatePlanDto) {}

export class ListPlansQueryDto {
  @IsOptional()
  @IsEnum(VehicleType)
  vehicleType?: VehicleType;
}

export class PurchaseMembershipDto {
  @IsUUID()
  planId: string;

  @IsOptional()
  @Matches(VEHICLE_NUMBER_REGEX, { message: VEHICLE_NUMBER_MESSAGE })
  vehicleNumber?: string;
}

export class ListMembershipsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(MembershipStatus)
  status?: MembershipStatus;
}
