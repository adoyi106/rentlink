import { ApiProperty } from '@nestjs/swagger';
import { KycDocumentType, KycVerificationStatus } from '@prisma/client';
import { ApiDate, ApiPrismaEnum } from 'src/shared/swagger/api-property.helpers';

export class KycUploadResponseDto {
  @ApiProperty({ description: 'Storage key of the uploaded image — pass it to POST kyc/verify', example: 'kyc/01JD.../selfie.jpg' })
  key!: string;
}

/** POST kyc/verify — the verification record without the encrypted ID number or image keys. */
export class KycVerificationResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  userId!: string;

  @ApiPrismaEnum(KycDocumentType, 'KycDocumentType')
  documentType!: KycDocumentType;

  @ApiPrismaEnum(KycVerificationStatus, 'KycVerificationStatus')
  status!: KycVerificationStatus;

  @ApiProperty({ nullable: true, example: 'dojah' })
  providerName!: string | null;

  @ApiProperty({ nullable: true })
  providerReference!: string | null;

  @ApiProperty({ nullable: true })
  failureReason!: string | null;

  @ApiProperty({ nullable: true })
  verifiedFullName!: string | null;

  @ApiProperty({ nullable: true })
  isNameMatched!: boolean | null;

  @ApiDate({ nullable: true })
  verifiedAt!: Date | null;

  @ApiDate()
  createdAt!: Date;

  @ApiDate()
  updatedAt!: Date;
}

/** One entry of GET kyc/status (newest first). Image URLs are signed and expire. */
export class KycStatusItemResponseDto {
  @ApiProperty()
  id!: string;

  @ApiPrismaEnum(KycDocumentType, 'KycDocumentType')
  documentType!: KycDocumentType;

  @ApiPrismaEnum(KycVerificationStatus, 'KycVerificationStatus')
  status!: KycVerificationStatus;

  @ApiProperty({ nullable: true })
  failureReason!: string | null;

  @ApiDate({ nullable: true })
  verifiedAt!: Date | null;

  @ApiDate()
  createdAt!: Date;

  @ApiProperty({ nullable: true, description: 'Signed URL' })
  frontImageUrl!: string | null;

  @ApiProperty({ description: 'Signed URL' })
  selfieImageUrl!: string;
}
