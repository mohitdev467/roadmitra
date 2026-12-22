import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { KycStatus, VehicleType } from '../../../common/enums';
import { DRIVING_LICENSE_REGEX } from '../../../common/validation';

export const UPLOAD_URL_REGEX = /^\/uploads\/[\w\-/.]+$/;

export class UpdateMechanicProfileDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(VehicleType, { each: true })
  vehicleTypes?: VehicleType[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  experienceYears?: number;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  bio?: string;

  @IsOptional()
  @Matches(/^\d{4}$/, { message: 'Provide only last 4 digits of Aadhaar' })
  aadhaarLast4?: string;

  @IsOptional()
  @Matches(DRIVING_LICENSE_REGEX, { message: 'Enter a valid driving licence number e.g. MH12 20190012345' })
  drivingLicenseNo?: string;

  @IsOptional()
  @Matches(UPLOAD_URL_REGEX, { message: 'Upload the Aadhaar document again' })
  aadhaarDocUrl?: string;

  @IsOptional()
  @Matches(UPLOAD_URL_REGEX, { message: 'Upload the driving licence again' })
  licenseDocUrl?: string;

  @IsOptional()
  @Matches(UPLOAD_URL_REGEX, { message: 'Upload the police verification certificate again' })
  policeCertUrl?: string;

  @IsOptional()
  @IsIn(['en', 'hi'])
  preferredLanguage?: string;
}

export class LocationDto {
  @IsLatitude()
  lat: number;

  @IsLongitude()
  lng: number;
}

export class SetOnlineDto {
  @IsBoolean()
  isOnline: boolean;

  @IsOptional()
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @IsLongitude()
  lng?: number;
}

export class NearbyQueryDto {
  @Type(() => Number)
  @IsLatitude()
  lat: number;

  @Type(() => Number)
  @IsLongitude()
  lng: number;

  @IsEnum(VehicleType)
  vehicleType: VehicleType;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(30)
  radiusKm?: number;
}

export class ListMechanicsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(KycStatus)
  kycStatus?: KycStatus;
}

export class SetKycDto {
  @IsEnum(KycStatus)
  kycStatus: KycStatus;

  @IsOptional()
  @IsBoolean()
  policeVerified?: boolean;

  @ValidateIf((o) => o.kycStatus === KycStatus.REJECTED)
  @IsString()
  @Length(5, 300, { message: 'Tell the mechanic why KYC was rejected (min 5 characters)' })
  kycNote?: string;
}
