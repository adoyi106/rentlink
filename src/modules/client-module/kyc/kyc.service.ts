import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/modules/db/prisma.service';
import { StorageService } from 'src/modules/storage/storage.service';
import { ImageUploadService } from 'src/modules/storage/image-upload.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { encryptDocumentNumber } from './document-encryption';
import { KycProviderFactory } from './kyc-provider.factory';
import { SubmitKycVerificationDto } from './dto/submit-kyc-verification.dto';

function normalizeDocumentNumber(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

function isNameMatched(
  dojah: { firstName?: string; lastName?: string; middleName?: string },
  user: { firstName: string; lastName: string },
): boolean {
  if (!dojah.lastName || dojah.lastName.trim().toLowerCase() !== user.lastName.trim().toLowerCase()) {
    return false;
  }
  const dojahGivenTokens = [dojah.firstName, dojah.middleName]
    .filter((v): v is string => !!v)
    .flatMap((v) => v.trim().toLowerCase().split(/\s+/));
  const userGivenTokens = user.firstName.trim().toLowerCase().split(/\s+/);
  return dojahGivenTokens.some((token) => userGivenTokens.includes(token));
}

@Injectable()
export class KycService {
    private readonly logger = new Logger(KycService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly imageUploadService: ImageUploadService,
    private readonly kycFactory: KycProviderFactory,
  ) {}


  async uploadImage(userId: string, slot: 'front' | 'back' | 'selfie', file: Express.Multer.File) {
    const user = await this.prisma.user.findUnique({ where: { publicId: userId } });
    if (!user) throw new AppError(ErrorCode.NotFound, 'Account not found');

    const folder = slot === 'selfie' ? 'kyc/selfies' : 'kyc/documents';
    return this.imageUploadService.uploadImage({
      buffer: file.buffer,
      fileName: file.originalname,
      contentType: file.mimetype,
      folder,
    });
  }

  async submitVerification(userId: string, dto: SubmitKycVerificationDto) {
    const user = await this.prisma.user.findUnique({ where: { publicId: userId } });
    if (!user) throw new AppError(ErrorCode.NotFound, 'Account not found');

    const record = await this.prisma.kycVerification.create({
      data: {
        userId: user.id,
        documentType: dto.documentType,
        idNumberEnc: encryptDocumentNumber(dto.documentNumber),
        frontImageKey: dto.frontImageKey,
        backImageKey: dto.backImageKey,
        selfieImageKey: dto.selfieImageKey,
        status: 'pending',
      },
    });

    const strategy = await this.kycFactory.getStrategy();
    const result = await strategy.verify({
      userId: user.id,
      documentType: dto.documentType,
      documentNumber: dto.documentNumber,
      firstName: user.firstName,
      lastName: user.lastName,
      frontImageKey: dto.frontImageKey,
    });
this.logger.log(`kyc result: ${JSON.stringify(result)}`);

    if (!result.success) {
      const updated = await this.prisma.kycVerification.update({
        where: { id: record.id },
        data: { status: 'failed', providerName: 'dojah', failureReason: result.failureReason },
      });
      const { idNumberEnc, frontImageKey, backImageKey, selfieImageKey, ...safe } = updated;
      return safe;
    }

    const nameMatched = isNameMatched(result, user);
    const documentNumberMatched =
      !result.documentNumber ||
      normalizeDocumentNumber(result.documentNumber) === normalizeDocumentNumber(dto.documentNumber);

    const verified = nameMatched && documentNumberMatched;
    const failureReason = !nameMatched
      ? 'Name does not match profile'
      : !documentNumberMatched
        ? 'Document number does not match submitted ID'
        : undefined;

    const updated = await this.prisma.kycVerification.update({
      where: { id: record.id },
      data: {
        status: verified ? 'verified' : 'failed',
        providerName: 'dojah',
        failureReason,
        verifiedFullName: `${result.firstName ?? ''} ${result.lastName ?? ''}`.trim(),
        isNameMatched: nameMatched,
        verifiedAt: verified ? new Date() : null,
      },
    });

    if (verified) {
      await this.prisma.user.update({ where: { id: user.id }, data: { isKycVerified: true, verificationState: { push: 'kyc'}} });
    }

    const { idNumberEnc, frontImageKey, backImageKey, selfieImageKey, ...safe } = updated;
    return safe;
  }

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { publicId: userId } });
    if (!user) throw new AppError(ErrorCode.NotFound, 'Account not found');

    const records = await this.prisma.kycVerification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    return Promise.all(records.map(async (r) => ({
      id: r.id,
      documentType: r.documentType,
      status: r.status,
      failureReason: r.failureReason,
      verifiedAt: r.verifiedAt,
      createdAt: r.createdAt,
      frontImageUrl: r.frontImageKey ? await this.storageService.getSignedUrl(r.frontImageKey) : null,
      selfieImageUrl: await this.storageService.getSignedUrl(r.selfieImageKey),
    })));
  }
}
