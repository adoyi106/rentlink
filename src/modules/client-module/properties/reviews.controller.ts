import { Controller, Get, Param, Query, Response } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { ListReviewsQueryDto } from './dto/review.dto';
import { Public } from 'src/shared/decorators/public.decorator';
import { ResponseFormat } from 'src/shared/utils/ResponseFormat';
import { FeatureFlag } from 'src/shared/decorators/feature-flag.decorator';
import { FeatureFlags } from 'src/shared/enum/feature-flags.enum';
import { ApiDataResponse, ApiStandardErrors } from 'src/shared/swagger/api-response.decorators';
import { ReviewPageResponseDto } from './dto/responses/review.response.dto';

@ApiTags('Reviews')
@ApiStandardErrors()
@FeatureFlag(FeatureFlags.Reviews)
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('units/:publicId')
  @ApiOperation({ summary: "A published unit's tenant reviews, paginated (behind the `reviews` feature flag)" })
  @ApiDataResponse(ReviewPageResponseDto)
  async unitReviews(
    @Param('publicId') publicId: string,
    @Query() query: ListReviewsQueryDto,
    @Response() res,
  ) {
    const result = await this.reviewsService.findForUnit(publicId, query);
    return ResponseFormat.successResponse(res, result, 'success');
  }
}
