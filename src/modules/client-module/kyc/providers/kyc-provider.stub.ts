import { Injectable } from '@nestjs/common';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { KycVerificationResult, KycVerificationStrategy } from './kyc-verification-strategy.interface';

@Injectable()
export class KycProviderStub implements KycVerificationStrategy {
  async verify(): Promise<KycVerificationResult> {
    throw new AppError(ErrorCode.Internal, 'KYC verification provider is not configured yet');
  }
}
