import { Injectable } from '@nestjs/common';
import { SignUpDto } from './dto/signUp.dto';
import * as bcrypt from 'bcrypt';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refreshTokenDto';
import { ForgotPasswordDto } from './dto/forgotPasswordDto';
import { MailService } from '../mail/mail.service';
import { ResetPasswordDto } from './dto/resetPasswordDto';
import { VerifyRegistrationOtpDto } from './dto/verifyRegistrationOtpDto';
import { VerifyForgotPasswordOtpDto } from './dto/verifyForgotPasswordOtpDto';
import { PrismaService } from 'src/modules/db/prisma.service';
import { TokenService } from './token/token.service';
import { NotificationService } from 'src/modules/notification/notification.service';
import { normalizeSignupInput } from './normalize-signup-input';
import { OtpService } from './otp/otp.service';
import { OtpPurpose } from './otp/otp-purpose.enum';
import { otpTemplate } from '../mail/templates/otpTemplate';
import { omitKeys } from 'src/shared/utils/omit-keys';
import { NotificationChannel, Prisma, Role } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
    private readonly mailService: MailService,
    private readonly notificationService: NotificationService,
    private readonly otpService: OtpService,
  ) {}

  async register(request: SignUpDto) {
    const normalized = normalizeSignupInput(request);

    try {
      const { user, isNewUser } = await this.prisma.$transaction(async (tx) => {
        const existingUser = await tx.user.findUnique({
          where: { email: normalized.email },
        });

        if (existingUser) {
          if (existingUser.isEmailVerified) {
            throw new AppError(
              ErrorCode.Conflict,
              'An account with this email already exists',
            );
          }
          // Incomplete signup — allow it to be resumed/updated rather than blocked outright.
          const updatedUser = await tx.user.update({
            where: { id: existingUser.id },
            data: {
              firstName: normalized.firstName,
              lastName: normalized.lastName,
              password: await bcrypt.hash(normalized.password, 10),
              phone: normalized.phone,
              countryCode: normalized.countryCode,
            },
          });
          return { user: updatedUser, isNewUser: false };
        }

        const newUser = await tx.user.create({
          data: {
            firstName: normalized.firstName,
            lastName: normalized.lastName,
            email: normalized.email,
            password: await bcrypt.hash(normalized.password, 10),
            phone: normalized.phone,
            countryCode: normalized.countryCode,
            ...(normalized.role
              ? { role: normalized.role as unknown as Role }
              : {}),
          },
        });
        return { user: newUser, isNewUser: true };
      });

      // OUTSIDE the transaction — only runs once the user row is durably committed.
      const otp = await this.otpService.generate(
        user.id,
        OtpPurpose.Registration,
      );

      await this.notificationService.send({
        channel: NotificationChannel.email,
        userId: user.id,
        to: user.email,
        title: 'Verify your RentLink account',
        body: otpTemplate({
          fullName: user.firstName,
          otp,
          heading: 'Verify your account',
          message:
            'Use the code below to verify your email address and complete your RentLink registration.',
        }),
      });

      return {
        message: isNewUser
          ? 'Registration started — check your email for a verification code'
          : 'Registration resumed — check your email for a verification code',
        userId: user.publicId,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new AppError(
          ErrorCode.Conflict,
          'An account with this email already exists',
        );
      }
      throw error;
    }
  }

  async verifyRegistrationOtp(dto: VerifyRegistrationOtpDto) {
    const user = await this.prisma.user.findUnique({
      where: { publicId: dto.userId },
    });
    if (!user) {
      throw new AppError(ErrorCode.NotFound, 'Account not found');
    }

    await this.otpService.verify(user.id, OtpPurpose.Registration, dto.otp);

    const verifiedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: { isEmailVerified: true, verificationState: { push: 'email' } },
    });

    const accessToken = this.tokenService.issueAccessToken(verifiedUser);
    const refreshToken =
      await this.tokenService.issueRefreshToken(verifiedUser);
    return { user: omitKeys(verifiedUser, ['id']), accessToken, refreshToken };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      omit: { password: false },
    });
    if (!user || user.isDeleted) {
      throw new AppError(ErrorCode.Unauthorized, 'Invalid credentials');
    }
    if (user.lockedOutTill && user.lockedOutTill > new Date()) {
      throw new AppError(ErrorCode.Forbidden, 'Account temporarily locked. Try again in 15mins.');
    }
    if (user.failedLoginAttempts > 5) {
      user.lockedOutTill = new Date(Date.now() + 15 * 60 * 1000);
      throw new AppError(
        ErrorCode.BadRequest,
        'Account temporarily locked. Try again in 15mins',
      );
    }
    const passwordMatches = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatches) {
      const failedLogAttempts = user.failedLoginAttempts + 1;
      const lockingOut = failedLogAttempts > 5;
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: lockingOut ? 0 : failedLogAttempts,
          lockedOutTill: lockingOut ? new Date(Date.now() + 15 * 60 * 1000) : null,
         },
      });
      throw new AppError(lockingOut ? ErrorCode.Forbidden : ErrorCode.Unauthorized,
        lockingOut ? "Account temporarily locked. Try again in 15 minutes." : 'Invalid credentials'
      );
    }

    const accessToken = this.tokenService.issueAccessToken(user);
    const refreshToken = await this.tokenService.issueRefreshToken(user);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedOutTill: null  },
    });
    const { password, id, ...safeUser } = user;
    return { user: safeUser, accessToken, refreshToken };
  }

  async refreshToken(dto: RefreshTokenDto) {
    const { userId, newRefreshToken } =
      await this.tokenService.verifyAndRotateRefreshToken(dto.refreshToken);

    const user = await this.prisma.user.findUnique({
      where: { publicId: userId },
    });
    if (!user || user.isDeleted || !user.isActive) {
      throw new AppError(
        ErrorCode.Unauthorized,
        'Account no longer accessible',
      );
    }

    const accessToken = this.tokenService.issueAccessToken(user);
    return { user: omitKeys(user, ['id']), accessToken, refreshToken: newRefreshToken };
  }

  async logout(dto: RefreshTokenDto) {
    await this.tokenService.revokeSessionByRefreshToken(dto.refreshToken);
    return { message: 'Logged out successfully' };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    // Deliberately return the same response whether or not the email exists — anti-enumeration.
    if (user && !user.isDeleted) {
      const otp = await this.otpService.generate(
        user.id,
        OtpPurpose.PasswordReset,
      );

      await this.notificationService.send({
        channel: NotificationChannel.email,
        userId: user.id,
        to: user.email,
        title: 'Reset your RentLink password',
        body: otpTemplate({
          fullName: user.firstName,
          otp,
          heading: 'Reset your password',
          message:
            'Use the code below to reset your RentLink account password.',
        }),
      });
    }

    return {
      message: 'If that email is registered, a reset code has been sent',
    };
  }

  async verifyForgotPasswordOtp(dto: VerifyForgotPasswordOtpDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) {
      throw new AppError(
        ErrorCode.Unauthorized,
        'OTP is invalid or has expired',
      );
    }

    await this.otpService.verify(user.id, OtpPurpose.PasswordReset, dto.otp);
    await this.otpService.markPasswordResetVerified(user.id);

    return { userId: user.publicId };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { publicId: dto.userId },
    });
    if (!user) {
      throw new AppError(
        ErrorCode.Unauthorized,
        'OTP is invalid or has expired',
      );
    }

    await this.otpService.consumePasswordResetVerified(user.id);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: await bcrypt.hash(dto.newPassword, 10) },
    });

    // Password changed — invalidate every existing session, not just this one.
    await this.tokenService.revokeAllSessions(user.id);

    return { message: 'Password reset successfully. Please sign in again.' };
  }
}
