import { ApiProperty } from '@nestjs/swagger';
import { ListingStatus } from '@prisma/client';
import { ApiDate, ApiPrismaEnum } from 'src/shared/swagger/api-property.helpers';

/** A property row without its internal `id`. Returned by create, update and publish. */
export class PropertyResponseDto {
  @ApiProperty({ example: '01JD3XK7M9Q2R8T5V6W4Y1Z0AB' })
  publicId!: string;

  @ApiProperty({ description: "Landlord's internal user id" })
  landlordId!: string;

  @ApiProperty({ nullable: true, example: 'Palm Court' })
  name!: string | null;

  @ApiProperty({ nullable: true, example: '12 Admiralty Way, Lekki, Lagos' })
  address!: string | null;

  @ApiProperty({ nullable: true, example: 6.4474 })
  latitude!: number | null;

  @ApiProperty({ nullable: true, example: 3.4728 })
  longitude!: number | null;

  @ApiPrismaEnum(ListingStatus, 'ListingStatus')
  status!: ListingStatus;

  @ApiDate({ nullable: true })
  publishedAt!: Date | null;

  @ApiDate()
  createdAt!: Date;

  @ApiDate()
  updatedAt!: Date;
}

/** GET properties/mine (array) and GET properties/:publicId. */
export class PropertySummaryResponseDto extends PropertyResponseDto {
  @ApiProperty({ example: 4 })
  unitCount!: number;

  @ApiProperty({ example: 0 })
  occupiedCount!: number;

  @ApiProperty({ example: 4 })
  vacantCount!: number;

  @ApiProperty({ nullable: true, description: 'Signed URL of the first image of the first unit that has one' })
  coverImageUrl!: string | null;
}

/** POST properties/geocode-preview. When the address can't be found, the response has no `data` key. */
export class GeocodeResultResponseDto {
  @ApiProperty({ example: 6.4474 })
  latitude!: number;

  @ApiProperty({ example: 3.4728 })
  longitude!: number;
}
