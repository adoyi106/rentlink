import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/modules/db/prisma.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { KycVerificationStrategy } from './providers/kyc-verification-strategy.interface';
import { KycProviderStub } from './providers/kyc-provider.stub';
import { KycProviderDojah } from './providers/kyc-provider.dojah';

@Injectable()
export class KycProviderFactory {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stub: KycProviderStub,
    private readonly dojah: KycProviderDojah,
  ) {}

  async getStrategy(): Promise<KycVerificationStrategy> {
    const active = await this.prisma.kycProvider.findFirst({ where: { isActive: true } });
    if (!active) throw new AppError(ErrorCode.NotFound, 'No active KYC provider configured');
   

    switch (active?.name) {
      case 'dojah':
         return this.dojah;
      default:
        throw new AppError(ErrorCode.NotFound, `Unsupported KYC provider "${active?.name}"`);
    }
  }
}
