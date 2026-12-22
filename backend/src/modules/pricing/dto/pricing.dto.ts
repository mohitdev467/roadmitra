import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { VehicleType } from '../../../common/enums';

export class UpsertPricingDto {
  @IsEnum(VehicleType)
  vehicleType: VehicleType;

  @IsNumber()
  @Min(0)
  visitFee: number;

  @IsNumber()
  @Min(0)
  freeKm: number;

  @IsNumber()
  @Min(0)
  perKmCharge: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  nightSurchargePercent: number;

  @IsNumber()
  @Min(0)
  @Max(50)
  commissionPercent: number;

  @IsNumber()
  @Min(0)
  @Max(500)
  platformFee: number;

  @IsNumber()
  @Min(0)
  @Max(1000)
  cancellationFee: number;
}

export class EstimateQueryDto {
  @IsEnum(VehicleType)
  vehicleType: VehicleType;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  distanceKm: number;

  @IsOptional()
  @IsUUID()
  serviceItemId?: string;
}
