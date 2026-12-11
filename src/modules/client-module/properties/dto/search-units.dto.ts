import { ApiProperty } from '@nestjs/swagger';
import {
  Amenity,
  BedroomCount,
  BuildingType,
  ListingType,
  PropertyType,
} from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class SearchUnitsDto {
  @ApiProperty({ enum: ListingType })
  @IsEnum(ListingType)
  listingType!: ListingType;

  @ApiProperty({ required: false, example: 'Lagos, Nigeria' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minPrice?: number;

  @ApiProperty()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxPrice?: number;

  // @ApiProperty()
  // @IsOptional()
  // @Type(() => Number)
  // @IsNumber()
  // annualRent?: number;

  @ApiProperty({ enum: BedroomCount, required: false })
  @IsOptional()
  @IsEnum(BedroomCount)
  bedrooms?: BedroomCount;

  @ApiProperty({ enum: PropertyType, required: false })
  @IsOptional()
  @IsEnum(PropertyType)
  propertyType?: PropertyType;

  @ApiProperty({ enum: BuildingType, required: false })
  @IsOptional()
  @IsEnum(BuildingType)
  buildingType?: BuildingType;

  @ApiProperty({
    enum: Amenity,
    isArray: true,
    required: false,
    description: 'Comma-separated, e.g. wifi,parking',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.split(',') : value,
  )
  @IsEnum(Amenity, { each: true })
  amenities?: Amenity[];

  @ApiProperty({ required: false, description: 'short_term only' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  guests?: number;

  @ApiProperty({
    required: false,
    enum: ['newest', 'top_rated'],
    default: 'newest',
  })
  @IsOptional()
  @IsIn(['newest', 'top_rated'])
  sort?: 'newest' | 'top_rated';

  @ApiProperty({ required: false, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ required: false, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;
}
