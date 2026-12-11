import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsString, ValidateIf } from 'class-validator';
import { KycDocumentType } from '@prisma/client';

export class SubmitKycVerificationDto {
  @ApiProperty({ enum: KycDocumentType })
  @IsEnum(KycDocumentType)
  documentType!: KycDocumentType;

  @ApiProperty()
  @IsString()
  documentNumber!: string;

  @ApiProperty({ required: false, description: 'Required for drivers_license and international_passport' })
  @ValidateIf((o) => o.documentType === KycDocumentType.drivers_license || o.documentType === KycDocumentType.international_passport)
  @IsDateString()
  dateOfBirth?: string;

  @ApiProperty({ required: false, description: 'Not required for bvn' })
  @ValidateIf((o) => o.documentType !== KycDocumentType.bvn)
  @IsString()
  frontImageKey?: string;

  @ApiProperty({ required: false, description: 'Only required for drivers_license' })
  @ValidateIf((o) => o.documentType === KycDocumentType.drivers_license)
  @IsString()
  backImageKey?: string;

  @ApiProperty()
  @IsString()
  selfieImageKey!: string;
}
