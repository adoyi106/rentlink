import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { RedisService } from 'src/modules/db/redis.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { generateOtp } from '../generate-otp';
import { OtpPurpose } from './otp-purpose.enum';

const OTP_TTL_SECONDS = 300;
const PASSWORD_RESET_VERIFIED_TTL_SECONDS = 600;

@Injectable()
export class OtpService {
  constructor(private readonly redis: RedisService) {}

  private key(userId: string, purpose: OtpPurpose): string {
    return `otp:${purpose}:${userId}`;
  }

  private verifiedFlagKey(userId: string): string {
    return `password-reset-verified:${userId}`;
  }

  async generate(userId: string, purpose: OtpPurpose): Promise<string> {
    const otp = generateOtp();
    await this.redis.set(this.key(userId, purpose), await bcrypt.hash(otp, 10), 'EX', OTP_TTL_SECONDS);
    return otp;
  }

  /** Throws on mismatch/expiry; deletes the stored hash on success (one-time use). */
  async verify(userId: string, purpose: OtpPurpose, submittedOtp: string): Promise<void> {
    const key = this.key(userId, purpose);
    const storedHash = await this.redis.get(key);
    if (!storedHash) {
      throw new AppError(ErrorCode.Unauthorized, 'OTP is invalid or has expired');
    }
    const matches = await bcrypt.compare(submittedOtp, storedHash);
    if (!matches) {
      throw new AppError(ErrorCode.Unauthorized, 'OTP is invalid or has expired');
    }
    await this.redis.del(key);
  }

  /** Set after a successful OTP verify, so resetPassword can be gated on it without re-sending the OTP. */
  async markPasswordResetVerified(userId: string): Promise<void> {
    await this.redis.set(this.verifiedFlagKey(userId), '1', 'EX', PASSWORD_RESET_VERIFIED_TTL_SECONDS);
  }

  /** Throws if the user never verified an OTP (or it expired); deletes the flag on success (one-time use). */
  async consumePasswordResetVerified(userId: string): Promise<void> {
    const key = this.verifiedFlagKey(userId);
    const flag = await this.redis.get(key);
    if (!flag) {
      throw new AppError(ErrorCode.Unauthorized, 'Password reset was not verified or has expired — request a new OTP');
    }
    await this.redis.del(key);
  }
}
