import { ApiProperty } from '@nestjs/swagger';
import {
  Amenity,
  BedroomCount,
  BuildingType,
  FeeFrequency,
  ListingMediaType,
  ListingStatus,
  ListingType,
  PropertyType,
} from '@prisma/client';
import { ApiDate, ApiDecimal, ApiPrismaEnum } from 'src/shared/swagger/api-property.helpers';

/** Unit columns that are safe for everyone to see (no `id`, `propertyId` or `ratingScore`). */
export class UnitFieldsDto {
  @ApiProperty({ example: '01JD3XK7M9Q2R8T5V6W4Y1Z0AB' })
  publicId!: string;

  @ApiProperty({ example: 'Flat 2B' })
  label!: string;

  @ApiPrismaEnum(ListingType, 'ListingType')
  listingType!: ListingType;

  @ApiPrismaEnum(ListingStatus, 'ListingStatus')
  status!: ListingStatus;

  @ApiPrismaEnum(PropertyType, 'PropertyType', { nullable: true })
  propertyType!: PropertyType | null;

  @ApiPrismaEnum(BuildingType, 'BuildingType', { nullable: true })
  buildingType!: BuildingType | null;

  @ApiPrismaEnum(Amenity, 'Amenity', { isArray: true })
  amenities!: Amenity[];

  @ApiPrismaEnum(BedroomCount, 'BedroomCount', { nullable: true })
  bedrooms!: BedroomCount | null;

  @ApiProperty({ nullable: true, example: 2 })
  bathrooms!: number | null;

  @ApiProperty({ nullable: true, example: 850 })
  squareFeet!: number | null;

  @ApiProperty({ nullable: true, example: 4, description: 'Short-term listings' })
  maxGuests!: number | null;

  @ApiDecimal({ nullable: true, example: '45000.00', description: 'Short-term price per night (Decimal as string)' })
  nightlyRate!: string | null;

  @ApiProperty({ nullable: true, example: 2, description: 'Short-term listings' })
  minimumStayNights!: number | null;

  @ApiDecimal({ nullable: true, example: '3500000.00', description: 'Long-term rent per year (Decimal as string)' })
  annualRent!: string | null;

  @ApiProperty({ nullable: true })
  description!: string | null;

  @ApiProperty()
  isOccupied!: boolean;

  @ApiDate({ nullable: true })
  publishedAt!: Date | null;

  @ApiDate()
  createdAt!: Date;

  @ApiDate()
  updatedAt!: Date;

  @ApiProperty({ nullable: true, example: 4.6 })
  ratingAvg!: number | null;

  @ApiProperty({ example: 12 })
  ratingCount!: number;
}

/** A unit as the owning landlord sees it. Returned by create unit, update and publish. */
export class UnitResponseDto extends UnitFieldsDto {
  @ApiProperty({ nullable: true, description: 'Internal ranking score used by search' })
  ratingScore!: number | null;
}

export class ListingFeeResponseDto {
  @ApiProperty()
  publicId!: string;

  @ApiProperty({ example: 'Service charge' })
  name!: string;

  @ApiDecimal({ example: '250000.00' })
  amount!: string;

  @ApiPrismaEnum(FeeFrequency, 'FeeFrequency')
  frequency!: FeeFrequency;
}

/** POST units/:publicId/media — the uploaded item (no URL yet). */
export class ListingMediaUploadResponseDto {
  @ApiProperty()
  publicId!: string;

  @ApiPrismaEnum(ListingMediaType, 'ListingMediaType')
  type!: ListingMediaType;

  @ApiProperty()
  storageKey!: string;

  @ApiProperty({ example: 0 })
  order!: number;

  @ApiDate()
  createdAt!: Date;
}

export class ListingMediaResponseDto extends ListingMediaUploadResponseDto {
  @ApiProperty({ description: 'Signed URL (expires)' })
  url!: string;
}

/** GET properties/:publicId/units — each unit with its fees and media. */
export class UnitDetailResponseDto extends UnitResponseDto {
  @ApiProperty({ type: () => [ListingFeeResponseDto] })
  fees!: ListingFeeResponseDto[];

  @ApiProperty({ type: () => [ListingMediaResponseDto], description: 'Ordered by `order`' })
  media!: ListingMediaResponseDto[];
}
