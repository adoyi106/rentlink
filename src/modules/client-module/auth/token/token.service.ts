import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Prisma, User } from '@prisma/client';
import configuration from 'src/libs/configuration';
import { PrismaService } from 'src/modules/db/prisma.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { SystemUsers } from 'src/shared/enum/users.enum';
import { TokenVendor, UserClaimsInfo } from './token-vendor';

const config = configuration();
const SALT_ROUNDS = 10;

type ClaimsUser = Pick<User, 'id' | 'publicId' | 'email' | 'firstName' | 'lastName' | 'phone' | 'role'>;
type PrismaClientOrTx = PrismaService | Prisma.TransactionClient;

@Injectable()
export class TokenService {
  constructor(private readonly prisma: PrismaService) {}

  private buildClaimsInfo(user: ClaimsUser, tokenType: 'access' | 'refresh'): UserClaimsInfo {
    return {
      id: user.publicId,
      email: user.email,
      phoneNumber: user.phone ?? '',
      firstName: user.firstName,
      lastName: user.lastName,
      // TODO: SystemUsers (TS enum) and Prisma's Role enum are kept in
      // sync by hand. This cast is the seam where that shows up.
      role: user.role as unknown as SystemUsers,
      tokenType,
    };
  }

  issueAccessToken(user: ClaimsUser): string {
    const vendor = new TokenVendor(this.buildClaimsInfo(user, 'access'));
    const result = vendor.vendToken(config.jwt.secret, config.jwt.issuer, config.jwt.audience, config.jwt.expiresInMinutes);
    if (!result) throw new AppError(ErrorCode.Internal, 'Failed to issue access token');
    return result.token;
  }

  /**
   * Creates a new session (RefreshToken row) — does not replace existing sessions on other devices.
   * Pass `tx` to participate in a transaction started by the caller (e.g. signup: user create + first session, atomically).
   */
  async issueRefreshToken(user: ClaimsUser, tx: PrismaClientOrTx = this.prisma): Promise<string> {
    const vendor = new TokenVendor(this.buildClaimsInfo(user, 'refresh'));
    const result = vendor.vendToken(config.jwt.refreshSecret, config.jwt.issuer, config.jwt.audience, config.jwt.refreshExpiresInMinutes);
    if (!result) throw new AppError(ErrorCode.Internal, 'Failed to issue refresh token');

    const tokenHash = await bcrypt.hash(result.token, SALT_ROUNDS);
    const expiryDate = new Date(Date.now() + config.jwt.refreshExpiresInMinutes * 60 * 1000);

    // New row per session/device — jti (from the vendor) becomes this row's primary key.
    await tx.refreshToken.create({
      data: { id: result.jti, userId: user.id, token: tokenHash, expiryDate },
    });

    return result.token;
  }

  /** Verifies signature+expiry+issuer/audience+tokenType, confirms against the stored hash, then rotates. */
  async verifyAndRotateRefreshToken(rawToken: string): Promise<{ userId: string; newRefreshToken: string }> {
    const claims = TokenVendor.readToken(rawToken, config.jwt.refreshSecret, config.jwt.issuer, config.jwt.audience);
    if (!claims || claims.tokenType !== 'refresh') {
      throw new AppError(ErrorCode.Unauthorized, 'Invalid or expired refresh token');
    }

    const publicId = TokenVendor.getUserId(claims)!;
    const jti = TokenVendor.getJti(claims)!;

    // The claim carries the public id; RefreshToken.userId is the internal FK — resolve the
    // user first so the comparison below is internal-id-to-internal-id, not public-to-internal.
    const user = await this.prisma.user.findUnique({ where: { publicId } });
    if (!user) {
      throw new AppError(ErrorCode.Unauthorized, 'Refresh token no longer valid');
    }

    // O(1) lookup by this session's own row id (the jti) — no full-table scan.
    const stored = await this.prisma.refreshToken.findUnique({ where: { id: jti } });
    if (!stored || stored.userId !== user.id || stored.isRevoked || stored.expiryDate < new Date()) {
      throw new AppError(ErrorCode.Unauthorized, 'Refresh token no longer valid');
    }

    const matches = await bcrypt.compare(rawToken, stored.token);
    if (!matches) {
      throw new AppError(ErrorCode.Unauthorized, 'Refresh token has been superseded');
    }

    // Rotate: revoke this session's old row and issue its replacement atomically —
    // if the process dies mid-rotation, we never end up with a revoked session and no replacement.
    const newRefreshToken = await this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.update({ where: { id: stored.id }, data: { isRevoked: true } });
      return this.issueRefreshToken(user, tx);
    });

    return { userId: user.publicId, newRefreshToken };
  }

  /** Logout on this device only. */
  async revokeSession(refreshTokenId: string): Promise<void> {
    await this.prisma.refreshToken.update({ where: { id: refreshTokenId }, data: { isRevoked: true } });
  }

  /** Logout on this device only — resolves the session from its own refresh token rather than requiring the caller to know its row id. */
  async revokeSessionByRefreshToken(rawToken: string): Promise<void> {
    const claims = TokenVendor.readToken(rawToken, config.jwt.refreshSecret, config.jwt.issuer, config.jwt.audience);
    const jti = claims ? TokenVendor.getJti(claims) : undefined;
    if (!claims || claims.tokenType !== 'refresh' || !jti) {
      throw new AppError(ErrorCode.Unauthorized, 'Invalid or expired refresh token');
    }

    await this.revokeSession(jti);
  }

  /** Logout everywhere (e.g. on password change). */
  async revokeAllSessions(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({ where: { userId }, data: { isRevoked: true } });
  }
}
