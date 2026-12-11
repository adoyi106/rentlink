import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';
import { KycProviderFactory } from './kyc-provider.factory';
import { KycProviderStub } from './providers/kyc-provider.stub';
import { KycProviderDojah } from './providers/kyc-provider.dojah';

@Module({
  imports: [MulterModule.register({ storage: memoryStorage() })],
  controllers: [KycController],
  providers: [KycService, KycProviderFactory, KycProviderStub, KycProviderDojah],
})
export class KycModule {}
