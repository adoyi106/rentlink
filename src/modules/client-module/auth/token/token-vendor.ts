import * as jwt from 'jsonwebtoken';
import { ulid } from 'ulid';
import { SystemUsers } from 'src/shared/enum/users.enum';

export interface UserClaimsInfo {
  id: string;
  email?: string;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  role: SystemUsers;
  tokenType: 'access' | 'refresh';
  additionalData?: Record<string, string | number | boolean>;
}

export class TokenVendor {
  private claims: Record<string, unknown>;

  constructor(claimsInfo: UserClaimsInfo) {
    this.claims = {
      sub: claimsInfo.id,
      firstName: claimsInfo.firstName,
      lastName: claimsInfo.lastName,
      phoneNumber: claimsInfo.phoneNumber,
      role: claimsInfo.role,
      tokenType: claimsInfo.tokenType,
      ...(claimsInfo.email ? { email: claimsInfo.email } : {}),
      ...(claimsInfo.additionalData ?? {}),
    };
  }

  vendToken(
    secret: string,
    issuer: string,
    audience: string,
    expMinutes = 15,
  ): { token: string; jti: string } | null {
    if (!secret) return null;

    const jti = ulid();
    const token = jwt.sign({ ...this.claims, jti }, secret, {
      expiresIn: `${expMinutes}m`,
      issuer,
      audience,
      algorithm: 'HS512',
    });

    return { token, jti };
  }

  static readToken(
    token: string,
    secret: string,
    issuer: string,
    audience: string,
  ): Record<string, any> | null {
    if (!token || !secret) return null;
    try {
      return jwt.verify(token, secret, { issuer, audience, algorithms: ['HS512'] }) as Record<string, any>;
    } catch {
      return null;
    }
  }

  static getClaimValue(claims: Record<string, any> | null, key: string): string | undefined {
    return claims?.[key];
  }

  static getUserId(claims: Record<string, any> | null): string | undefined {
    return TokenVendor.getClaimValue(claims, 'sub');
  }

  static getJti(claims: Record<string, any> | null): string | undefined {
    return TokenVendor.getClaimValue(claims, 'jti');
  }

  static getPhoneNumber(claims: Record<string, any> | null): string | undefined {
    return TokenVendor.getClaimValue(claims, 'phoneNumber');
  }

  static getRole(claims: Record<string, any> | null): SystemUsers | undefined {
    return TokenVendor.getClaimValue(claims, 'role') as SystemUsers | undefined;
  }
}
