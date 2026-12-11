import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class UploadKycImageDto {
  @ApiProperty({ enum: ['front', 'back', 'selfie'] })
  @IsIn(['front', 'back', 'selfie'])
  slot!: 'front' | 'back' | 'selfie';
}
