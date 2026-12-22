import { IsNumber, IsOptional, IsString, IsUUID, Length, Matches, Max, Min } from 'class-validator';
import { VEHICLE_NUMBER_MESSAGE, VEHICLE_NUMBER_REGEX } from '../../../common/validation';

export class CreateOrderDto {
  @IsUUID()
  bookingId: string;
}

export class MembershipOrderDto {
  @IsUUID()
  planId: string;

  @IsOptional()
  @Matches(VEHICLE_NUMBER_REGEX, { message: VEHICLE_NUMBER_MESSAGE })
  vehicleNumber?: string;
}

export class WalletTopupDto {
  /** Garage id for owners; omitted by independent mechanics */
  @IsOptional()
  @IsUUID()
  ownerId?: string;

  @IsNumber({ maxDecimalPlaces: 0 }, { message: 'Enter a whole rupee amount' })
  @Min(100, { message: 'Minimum top-up is ₹100' })
  @Max(50000, { message: 'Maximum top-up is ₹50,000' })
  amount: number;
}

export class VerifyPaymentDto {
  @IsString()
  @Length(5, 80)
  orderId: string;

  @IsString()
  @Length(2, 80)
  paymentId: string;

  @IsString()
  @Length(2, 200)
  signature: string;
}

export class CashPaymentDto {
  @IsUUID()
  bookingId: string;
}
