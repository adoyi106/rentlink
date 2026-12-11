import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BedroomCount, ListingType } from '@prisma/client';
import { ApiDate, ApiDecimal, ApiPrismaEnum } from 'src/shared/swagger/api-property.helpers';
import { ListingFeeResponseDto, ListingMediaResponseDto, UnitFieldsDto } from './unit.response.dto';

// ---------- GET search/search ----------

export class SearchResultPropertyDto {
  @ApiProperty({ nullable: true, example: 'Palm Court' })
  name!: string | null;

  @ApiProperty({ nullable: true, example: '12 Admiralty Way, Lekki, Lagos' })
  address!: string | null;

  @ApiProperty({ nullable: true, example: 6.4474 })
  latitude!: number | null;

  @ApiProperty({ nullable: true, example: 3.4728 })
  longitude!: number | null;
}

/** One search card. */
export class SearchResultResponseDto extends UnitFieldsDto {
  @ApiProperty({ type: () => SearchResultPropertyDto })
  property!: SearchResultPropertyDto;

  @ApiProperty({ nullable: true, description: 'Signed URL of the first image' })
  coverImageUrl!: string | null;
}

// ---------- GET search/units/:publicId (listing details page) ----------

export class RentAmountResponseDto {
  @ApiDecimal({ nullable: true, example: '3500000.00', description: 'Rent for one period; null when the landlord has not set it' })
  amount!: string | null;

  @ApiProperty({ enum: ['yearly', 'nightly'], example: 'yearly' })
  period!: 'yearly' | 'nightly';
}

/**
 * Itemised and totalled costs. Which fields are present depends on `listingType`:
 * - long_term: `yearlyFees`, `moveInTotal`, `renewalTotal`
 * - short_term: `minimumStayNights`, `minimumStayTotal`
 * Totals are null when the rent itself isn't set.
 */
export class CostSummaryResponseDto {
  @ApiProperty({ example: 'NGN' })
  currency!: string;

  @ApiProperty({ type: () => RentAmountResponseDto })
  rent!: RentAmountResponseDto;

  @ApiDecimal({ example: '500000.00', description: 'Sum of all one-time fees' })
  oneTimeFees!: string;

  @ApiPropertyOptional({ type: String, example: '250000.00', description: 'long_term only — sum of yearly fees' })
  yearlyFees?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: '4250000.00',
    description: 'long_term only — rent + one-time fees + yearly fees (what you pay up front)',
  })
  moveInTotal?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: '3750000.00',
    description: 'long_term only — rent + yearly fees (what you pay each following year)',
  })
  renewalTotal?: string | null;

  @ApiPropertyOptional({ example: 2, description: 'short_term only — minimum nights (defaults to 1)' })
  minimumStayNights?: number;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: '140000.00',
    description: 'short_term only — nightly rate × minimum nights + one-time fees',
  })
  minimumStayTotal?: string | null;
}

/** Another published unit in the same property. */
export class OtherUnitResponseDto {
  @ApiProperty()
  publicId!: string;

  @ApiProperty({ example: 'Flat 3A' })
  label!: string;

  @ApiPrismaEnum(ListingType, 'ListingType')
  listingType!: ListingType;

  @ApiPrismaEnum(BedroomCount, 'BedroomCount', { nullable: true })
  bedrooms!: BedroomCount | null;

  @ApiProperty({ nullable: true, example: 2 })
  bathrooms!: number | null;

  @ApiDecimal({ nullable: true, example: '3500000.00' })
  annualRent!: string | null;

  @ApiDecimal({ nullable: true, example: '45000.00' })
  nightlyRate!: string | null;

  @ApiProperty()
  isOccupied!: boolean;
}

export class ListingPropertyResponseDto {
  @ApiProperty()
  publicId!: string;

  @ApiProperty({ nullable: true, example: 'Palm Court' })
  name!: string | null;

  @ApiProperty({ nullable: true, example: '12 Admiralty Way, Lekki, Lagos' })
  address!: string | null;

  @ApiProperty({ nullable: true, example: 6.4474, description: 'Exact location; null when not set — fall back to `address`' })
  latitude!: number | null;

  @ApiProperty({ nullable: true, example: 3.4728, description: 'Exact location; null when not set — fall back to `address`' })
  longitude!: number | null;

  @ApiDate({ nullable: true })
  publishedAt!: Date | null;

  @ApiProperty({ type: () => [OtherUnitResponseDto], description: 'Other published units in this property' })
  otherUnits!: OtherUnitResponseDto[];
}

/** Public landlord profile — no contact details. */
export class PublicLandlordResponseDto {
  @ApiProperty()
  publicId!: string;

  @ApiProperty({ example: 'Ada' })
  firstName!: string;

  @ApiProperty({ nullable: true })
  avatarUrl!: string | null;

  @ApiProperty()
  isKycVerified!: boolean;

  @ApiDate({ description: 'When the landlord joined' })
  memberSince!: Date;
}

export class ListingDetailResponseDto extends UnitFieldsDto {
  @ApiProperty({ type: () => [ListingFeeResponseDto] })
  fees!: ListingFeeResponseDto[];

  @ApiProperty({ type: () => [ListingMediaResponseDto], description: 'Images and videos, ordered by `order`' })
  media!: ListingMediaResponseDto[];

  @ApiProperty({ type: () => CostSummaryResponseDto })
  costSummary!: CostSummaryResponseDto;

  @ApiProperty({ type: () => ListingPropertyResponseDto })
  property!: ListingPropertyResponseDto;

  @ApiProperty({ type: () => PublicLandlordResponseDto })
  landlord!: PublicLandlordResponseDto;
}
