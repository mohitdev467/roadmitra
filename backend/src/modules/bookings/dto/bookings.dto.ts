import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { BookingStatus, BookingType, QuoteItemKind, VehicleType } from '../../../common/enums';
import { VEHICLE_NUMBER_MESSAGE, VEHICLE_NUMBER_REGEX } from '../../../common/validation';
import { UPLOAD_URL_REGEX } from '../../mechanics/dto/mechanics.dto';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value);

export class CreateBookingDto {
  @IsOptional()
  @IsEnum(BookingType)
  type?: BookingType;

  @IsEnum(VehicleType)
  vehicleType: VehicleType;

  @IsOptional()
  @Matches(VEHICLE_NUMBER_REGEX, { message: VEHICLE_NUMBER_MESSAGE })
  vehicleNumber?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 80)
  vehicleModel?: string;

  @Transform(trim)
  @IsString()
  @Length(5, 1000, { message: 'Describe the problem in at least 5 characters' })
  issueDescription: string;

  @IsLatitude()
  latitude: number;

  @IsLongitude()
  longitude: number;

  @Transform(trim)
  @IsString()
  @Length(3, 300)
  address: string;

  @ValidateIf((o) => o.type === BookingType.DOORSTEP || o.serviceItemId !== undefined)
  @IsUUID('4', { message: 'Choose a service package' })
  serviceItemId?: string;

  @ValidateIf((o) => o.type === BookingType.DOORSTEP)
  @IsDateString({}, { message: 'Choose a valid date & time slot' })
  scheduledAt?: string;

  @IsOptional()
  @IsUUID()
  preferredMechanicId?: string;
}

export class ListBookingsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @IsOptional()
  @IsEnum(BookingType)
  type?: BookingType;
}

export class ArriveDto {
  @Matches(/^\d{4}$/, { message: 'OTP must be 4 digits' })
  otp: string;
}

export class QuoteItemDto {
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  title: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1, { message: 'Amount must be at least ₹1' })
  @Max(200000)
  amount: number;

  @IsEnum(QuoteItemKind)
  kind: QuoteItemKind;

  @IsOptional()
  @IsUUID()
  serviceItemId?: string;

  @IsOptional()
  @Matches(UPLOAD_URL_REGEX, { message: 'Upload the part bill photo again' })
  billPhotoUrl?: string;
}

export class QuoteDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items: QuoteItemDto[];
}

export class RespondQuoteDto {
  @IsBoolean()
  approve: boolean;
}

export class CancelBookingDto {
  @Transform(trim)
  @IsString()
  @Length(3, 300)
  reason: string;
}

export class RateBookingDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(0, 1000)
  review?: string;
}

export class AssignMechanicDto {
  @IsUUID()
  mechanicUserId: string;
}
