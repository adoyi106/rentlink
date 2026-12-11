import { ApiProperty } from '@nestjs/swagger';
import { ReviewerRole } from '@prisma/client';
import { ApiDate, ApiPrismaEnum } from 'src/shared/swagger/api-property.helpers';

/** A review without internal ids. Returned by review create/update. */
export class ReviewResponseDto {
  @ApiProperty()
  publicId!: string;

  @ApiPrismaEnum(ReviewerRole, 'ReviewerRole')
  reviewerRole!: ReviewerRole;

  @ApiProperty({ minimum: 1, maximum: 5, example: 5 })
  rating!: number;

  @ApiProperty({ nullable: true, example: 'Quiet and well maintained.' })
  comment!: string | null;

  @ApiDate()
  createdAt!: Date;

  @ApiDate()
  updatedAt!: Date;
}

export class ReviewerDto {
  @ApiProperty({ example: 'Ada', description: 'First name only — reviews are public' })
  firstName!: string;

  @ApiProperty({ nullable: true })
  avatarUrl!: string | null;
}

export class ReviewListItemResponseDto extends ReviewResponseDto {
  @ApiProperty({ type: () => ReviewerDto })
  reviewer!: ReviewerDto;
}

/** GET reviews/units/:publicId and GET landlord/tenants/:publicId/reviews. */
export class ReviewPageResponseDto {
  @ApiProperty({ nullable: true, example: 4.6 })
  averageRating!: number | null;

  @ApiProperty({ example: 12, description: 'Total number of reviews' })
  reviewCount!: number;

  @ApiProperty({ type: () => [ReviewListItemResponseDto] })
  results!: ReviewListItemResponseDto[];

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;

  @ApiProperty({ example: 2 })
  totalPages!: number;
}
