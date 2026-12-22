import { IsBoolean, IsEnum, IsOptional, IsString, Length, Matches, ValidateIf } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { Role } from '../../../common/enums';
import { INDIAN_PHONE_MESSAGE, INDIAN_PHONE_REGEX, NAME_MESSAGE, NAME_REGEX } from '../../../common/validation';

export { INDIAN_PHONE_REGEX };

export class ListUsersQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}

export class UpdateUserStatusDto {
  @IsBoolean()
  isActive: boolean;
}

export class UpdateProfileDto {
  @IsOptional()
  @Matches(NAME_REGEX, { message: NAME_MESSAGE })
  name?: string;

  @IsOptional()
  @Matches(INDIAN_PHONE_REGEX, { message: INDIAN_PHONE_MESSAGE })
  phone?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(https?:\/\/|\/uploads\/)/, { message: 'Avatar must be an uploaded image or an http(s) URL' })
  avatarUrl?: string;

  @IsOptional()
  @ValidateIf((o) => o.emergencyContactName !== null)
  @Matches(NAME_REGEX, { message: NAME_MESSAGE })
  emergencyContactName?: string | null;

  @IsOptional()
  @ValidateIf((o) => o.emergencyContactPhone !== null)
  @Matches(INDIAN_PHONE_REGEX, { message: INDIAN_PHONE_MESSAGE })
  emergencyContactPhone?: string | null;
}
