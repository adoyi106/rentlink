import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateFeatureFlagDto {
  @ApiProperty({
    example: 'reviews',
    description:
      'lowercase snake_case; must match a FeatureFlags enum value to be used in code',
  })
  @IsString()
  @Matches(/^[a-z0-9_]+$/)
  @MaxLength(64)
  name!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}

export class ToggleFeatureFlagDto {
  @ApiProperty()
  @IsBoolean()
  isEnabled!: boolean;
}
