import { ApiProperty } from '@nestjs/swagger';
import { ApplicationStatus, ListingType } from '@prisma/client';
import { ApiDate, ApiPrismaEnum } from 'src/shared/swagger/api-property.helpers';

/** An application without internal ids. Returned by POST tenant/units/:publicId/applications. */
export class ApplicationResponseDto {
  @ApiProperty()
  publicId!: string;

  @ApiPrismaEnum(ApplicationStatus, 'ApplicationStatus')
  status!: ApplicationStatus;

  @ApiDate({ nullable: true, description: 'Short-term stays' })
  checkIn!: Date | null;

  @ApiDate({ nullable: true, description: 'Short-term stays' })
  checkOut!: Date | null;

  @ApiProperty({ nullable: true })
  message!: string | null;

  @ApiDate()
  createdAt!: Date;

  @ApiDate()
  updatedAt!: Date;

  @ApiDate({ nullable: true })
  decidedAt!: Date | null;

  @ApiDate({ nullable: true })
  endedAt!: Date | null;
}

export class ApplicationUnitPropertyDto {
  @ApiProperty({ nullable: true })
  name!: string | null;

  @ApiProperty({ nullable: true })
  address!: string | null;
}

export class ApplicationUnitDto {
  @ApiProperty()
  publicId!: string;

  @ApiProperty({ example: 'Flat 2B' })
  label!: string;

  @ApiPrismaEnum(ListingType, 'ListingType')
  listingType!: ListingType;

  @ApiProperty({ type: () => ApplicationUnitPropertyDto })
  property!: ApplicationUnitPropertyDto;
}

/** GET tenant/applications — each application with the unit it's for. */
export class TenantApplicationResponseDto extends ApplicationResponseDto {
  @ApiProperty({ type: () => ApplicationUnitDto })
  unit!: ApplicationUnitDto;
}

export class ApplicantDto {
  @ApiProperty()
  publicId!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ nullable: true })
  phone!: string | null;

  @ApiProperty({ nullable: true, example: 4.5 })
  tenantRatingAvg!: number | null;

  @ApiProperty({ example: 3 })
  tenantRatingCount!: number;
}

/** GET landlord/units/:publicId/applications — each application with the applicant. */
export class LandlordApplicationResponseDto extends ApplicationResponseDto {
  @ApiProperty({ type: () => ApplicantDto })
  tenant!: ApplicantDto;
}
