import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  Equals,
  IsArray,
  IsEmail,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  ValidateIf,
} from 'class-validator';
import { Role, VehicleType } from '../../../common/enums';
import { INDIAN_PHONE_REGEX, NAME_MESSAGE, NAME_REGEX } from '../../../common/validation';

export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;
export const PASSWORD_MESSAGE =
  'Password must be 8+ characters with uppercase, lowercase, number and special character';

export const SELF_REGISTER_ROLES = [Role.CUSTOMER, Role.MECHANIC, Role.GARAGE_OWNER] as const;

export class RegisterDto {
  @Transform(({ value }) => String(value ?? '').replace(/\s+/g, ' ').trim())
  @Matches(NAME_REGEX, { message: NAME_MESSAGE })
  name: string;

  @IsEmail()
  @Transform(({ value }) => String(value).toLowerCase().trim())
  email: string;

  @Matches(INDIAN_PHONE_REGEX, { message: 'Enter a valid 10 digit Indian mobile number' })
  phone: string;

  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  password: string;

  @IsIn(SELF_REGISTER_ROLES)
  role: Role;

  @ValidateIf((o) => o.role === Role.MECHANIC)
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(VehicleType, { each: true })
  vehicleTypes?: VehicleType[];

  @Equals(true, { message: 'Please accept the Terms of Service and Privacy Policy' })
  acceptTerms: boolean;

  /** Mechanics are independent service partners and must accept the partner agreement */
  @ValidateIf((o) => o.role === Role.MECHANIC)
  @Equals(true, { message: 'Please accept the Partner Agreement to join as a mechanic' })
  acceptPartnerAgreement?: boolean;
}

export class LoginDto {
  @IsEmail()
  @Transform(({ value }) => String(value).toLowerCase().trim())
  email: string;

  @IsString()
  @Length(1, 64)
  password: string;
}

export class ForgotPasswordDto {
  @IsEmail()
  @Transform(({ value }) => String(value).toLowerCase().trim())
  email: string;
}

export class ResetPasswordDto {
  @IsString()
  @Length(20, 200)
  token: string;

  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  password: string;
}

export class VerifyEmailDto {
  @IsString()
  @Length(20, 200)
  token: string;
}

export class ChangePasswordDto {
  @IsString()
  currentPassword: string;

  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  newPassword: string;
}

export class RefreshDto {
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
