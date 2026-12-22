import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { DataSource, MoreThan } from 'typeorm';
import { Role } from '../../../common/enums';
import { MailService } from '../../mail/services/mail.service';
import { MechanicsService } from '../../mechanics/services/mechanics.service';
import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/services/users.service';
import { ChangePasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from '../dto/auth.dto';

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
export const BCRYPT_ROUNDS = 12;

export interface AuthResult {
  user: User;
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly mechanics: MechanicsService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
    private readonly dataSource: DataSource,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    await this.users.assertUnique(dto.email, dto.phone);
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const verifyToken = randomBytes(32).toString('hex');

    const user = await this.dataSource.transaction(async (manager) => {
      const created = await manager.getRepository(User).save(
        manager.getRepository(User).create({
          name: dto.name,
          email: dto.email,
          phone: dto.phone,
          passwordHash,
          role: dto.role,
          emailVerifyToken: sha256(verifyToken),
        }),
      );
      if (dto.role === Role.MECHANIC) {
        await this.mechanics.createProfile(
          { userId: created.id, vehicleTypes: dto.vehicleTypes, agreementAcceptedAt: new Date() },
          manager,
        );
      }
      return created;
    });

    await this.mail.sendVerifyEmail(user.email, user.name, this.verifyUrl(verifyToken), user.role);
    return this.issueTokens(await this.users.findById(user.id));
  }

  async resendVerification(userId: string) {
    const user = await this.users.findById(userId);
    if (user.isEmailVerified) return { message: 'Your email is already verified' };
    const verifyToken = randomBytes(32).toString('hex');
    await this.users.update(user.id, { emailVerifyToken: sha256(verifyToken) });
    await this.mail.sendVerifyEmail(user.email, user.name, this.verifyUrl(verifyToken), user.role);
    return { message: `Verification link sent to ${user.email}` };
  }

  private verifyUrl(token: string) {
    return `${this.config.get('frontendUrl')}/verify-email?token=${token}`;
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.users.findByEmailWithSecrets(dto.email);
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.isActive) throw new ForbiddenException('Your account has been suspended. Contact support.');
    await this.users.update(user.id, { lastLoginAt: new Date() });
    return this.issueTokens(await this.users.findById(user.id));
  }

  async refresh(refreshToken: string | undefined): Promise<AuthResult> {
    if (!refreshToken) throw new UnauthorizedException('Session expired');
    let payload: { sub: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, { secret: this.config.get('jwt.refreshSecret') });
    } catch {
      throw new UnauthorizedException('Session expired');
    }
    const user = await this.users.findByIdWithSecrets(payload.sub);
    if (!user || !user.isActive || !user.refreshTokenHash || user.refreshTokenHash !== sha256(refreshToken)) {
      throw new UnauthorizedException('Session expired');
    }
    return this.issueTokens(await this.users.findById(user.id));
  }

  async logout(userId: string) {
    await this.users.update(userId, { refreshTokenHash: null });
  }

  async forgotPassword(email: string) {
    const user = await this.users.findOneBy({ email });
    if (user && user.isActive) {
      const token = randomBytes(32).toString('hex');
      await this.users.update(user.id, {
        resetPasswordToken: sha256(token),
        resetPasswordExpires: new Date(Date.now() + 30 * 60 * 1000),
      });
      await this.mail.sendPasswordReset(
        user.email,
        user.name,
        `${this.config.get('frontendUrl')}/reset-password?token=${token}`,
      );
    }
    return { message: 'If an account exists for this email, a reset link has been sent.' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.users.findOneBy({
      resetPasswordToken: sha256(dto.token),
      resetPasswordExpires: MoreThan(new Date()),
    });
    if (!user) throw new BadRequestException('Reset link is invalid or has expired');
    // A reset link also proves inbox ownership, and every other session is signed out.
    await this.users.update(user.id, {
      passwordHash: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
      resetPasswordToken: null,
      resetPasswordExpires: null,
      refreshTokenHash: null,
      isEmailVerified: true,
    });
    await this.mail.sendPasswordChanged(user.email, user.name, `${this.config.get('frontendUrl')}/forgot-password`);
    return { message: 'Password updated. Please login with your new password.' };
  }

  async verifyEmail(token: string) {
    const user = await this.users.findOneBy({ emailVerifyToken: sha256(token) });
    if (!user) throw new BadRequestException('Verification link is invalid or already used');
    await this.users.update(user.id, { isEmailVerified: true, emailVerifyToken: null });
    await this.mail.sendWelcome(user.email, user.name, user.role, `${this.config.get('frontendUrl')}/login`);
    return { message: 'Email verified successfully' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.users.findByIdWithSecrets(userId);
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new BadRequestException('Current password is incorrect');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from the current password');
    }
    await this.users.update(userId, { passwordHash: await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS) });
    await this.mail.sendPasswordChanged(user.email, user.name, `${this.config.get('frontendUrl')}/forgot-password`);
    return { message: 'Password changed successfully' };
  }

  private async issueTokens(user: User): Promise<AuthResult> {
    const payload = { sub: user.id, role: user.role, email: user.email };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.get('jwt.accessSecret'),
      expiresIn: this.config.get('jwt.accessExpires'),
    });
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti: randomBytes(8).toString('hex') },
      {
        secret: this.config.get('jwt.refreshSecret'),
        expiresIn: `${this.config.get('jwt.refreshExpiresDays')}d`,
      },
    );
    await this.users.update(user.id, { refreshTokenHash: sha256(refreshToken) });
    return { user, accessToken, refreshToken };
  }
}
