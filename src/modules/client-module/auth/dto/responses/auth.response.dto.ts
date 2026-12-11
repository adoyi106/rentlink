import { ApiProperty } from '@nestjs/swagger';
import { Role, VerificationType } from '@prisma/client';
import { ApiDate, ApiPrismaEnum } from 'src/shared/swagger/api-property.helpers';

/** A user as returned by auth endpoints: every User column except `id` and `password`. */
export class SafeUserResponseDto {
  @ApiProperty({ example: '01JD3XK7M9Q2R8T5V6W4Y1Z0AB' })
  publicId!: string;

  @ApiProperty({ example: 'Ada' })
  firstName!: string;

  @ApiProperty({ example: 'Okafor' })
  lastName!: string;

  @ApiProperty({ example: 'ada@example.com' })
  email!: string;

  @ApiProperty({ example: '8031234567', nullable: true })
  phone!: string | null;

  @ApiProperty({ example: '+234' })
  countryCode!: string;

  @ApiPrismaEnum(Role, 'Role')
  role!: Role;

  @ApiProperty({ nullable: true, example: null })
  avatarUrl!: string | null;

  @ApiProperty({ nullable: true })
  isEmailVerified!: boolean | null;

  @ApiProperty({ nullable: true })
  isPhoneVerified!: boolean | null;

  @ApiPrismaEnum(VerificationType, 'VerificationType', { isArray: true })
  verificationState!: VerificationType[];

  @ApiProperty()
  isKycVerified!: boolean;

  @ApiProperty()
  isDeleted!: boolean;

  @ApiDate({ nullable: true })
  deletedAt!: Date | null;

  @ApiProperty({ nullable: true })
  lastLoginDevice!: string | null;

  @ApiProperty({ nullable: true })
  lastLoginIp!: string | null;

  @ApiDate({ nullable: true })
  lockedOutTill!: Date | null;

  @ApiProperty({ example: 0 })
  failedLoginAttempts!: number;

  @ApiDate({ nullable: true })
  lastLogoutAt!: Date | null;

  @ApiProperty()
  isActive!: boolean;

  @ApiDate()
  createdAt!: Date;

  @ApiDate()
  updatedAt!: Date;

  @ApiProperty({ nullable: true, example: 4.5 })
  tenantRatingAvg!: number | null;

  @ApiProperty({ example: 0 })
  tenantRatingCount!: number;
}

/** Returned by verify-registration-otp, signin and refresh-token. */
export class AuthSessionResponseDto {
  @ApiProperty({ type: () => SafeUserResponseDto })
  user!: SafeUserResponseDto;

  @ApiProperty({ description: 'Short-lived JWT — send as `Authorization: Bearer <token>`' })
  accessToken!: string;

  @ApiProperty({ description: 'Use with POST auth/refresh-token. Rotated on every refresh.' })
  refreshToken!: string;
}

export class SignupResponseDto {
  @ApiProperty({ example: 'An OTP has been sent to your email' })
  message!: string;

  @ApiProperty({ description: "The new user's publicId", example: '01JD3XK7M9Q2R8T5V6W4Y1Z0AB' })
  userId!: string;
}

export class VerifyForgotPasswordOtpResponseDto {
  @ApiProperty({ description: "The user's publicId — pass it to auth/resetPassword", example: '01JD3XK7M9Q2R8T5V6W4Y1Z0AB' })
  userId!: string;
}
