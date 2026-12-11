import { ApiProperty } from '@nestjs/swagger';
import { ApiDate } from 'src/shared/swagger/api-property.helpers';

export class FeatureFlagResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'reviews' })
  name!: string;

  @ApiProperty({ nullable: true })
  description!: string | null;

  @ApiProperty({ description: 'Global default for users without their own setting' })
  isEnabled!: boolean;

  @ApiDate()
  createdAt!: Date;

  @ApiDate()
  updatedAt!: Date;
}

/** PUT admin/users/:publicId/features — the stored per-user setting. */
export class UserFeatureSettingResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ description: 'Internal user id' })
  userId!: string;

  @ApiProperty({ example: 'engagement' })
  categoryName!: string;

  @ApiProperty()
  categoryEnabled!: boolean;

  @ApiProperty({ example: 'reviews' })
  featureName!: string;

  @ApiProperty()
  isEnabled!: boolean;

  @ApiProperty({ nullable: true, description: "Internal id of the admin who last changed it" })
  changedBy!: string | null;

  @ApiDate()
  createdAt!: Date;

  @ApiDate()
  updatedAt!: Date;
}

/** GET admin/users/:publicId/features — what the user actually gets. */
export class EffectiveUserFeatureResponseDto {
  @ApiProperty({ example: 'reviews' })
  name!: string;

  @ApiProperty()
  isEnabled!: boolean;

  @ApiProperty({ enum: ['user', 'global'], description: '`user` = a per-user setting applies; `global` = the flag default' })
  source!: 'user' | 'global';
}
