import { Body, Controller, Get, Param, Patch, Post, Query, Req, Response } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApplicationsService } from "./applications.service";
import { ReviewsService } from "./reviews.service";
import { CreateReviewDto, ListReviewsQueryDto, UpdateReviewDto } from "./dto/review.dto";
import { ResponseFormat } from "src/shared/utils/ResponseFormat";
import { Roles } from "src/shared/decorators/roles.decorator";
import { SystemUsers } from "src/shared/enum/users.enum";
import { FeatureFlag } from "src/shared/decorators/feature-flag.decorator";
import { FeatureFlags } from "src/shared/enum/feature-flags.enum";
import { ApiDataResponse, ApiStandardErrors } from "src/shared/swagger/api-response.decorators";
import { MessageDataDto } from "src/shared/swagger/envelope.dto";
import { LandlordApplicationResponseDto } from "./dto/responses/application.response.dto";
import { ReviewPageResponseDto, ReviewResponseDto } from "./dto/responses/review.response.dto";

@ApiTags('Landlord applications')
@ApiBearerAuth('JWT')
@ApiStandardErrors({ roles: true })
@Roles(SystemUsers.Landlord)
@Controller('landlord')
export class LandlordApplicationsController {
    constructor(
        private readonly applicationsService: ApplicationsService,
        private readonly reviewsService: ReviewsService,
    ) {}

    @Get('units/:publicId/applications')
    @ApiOperation({ summary: 'Applications for one of your units, with applicant details' })
    @ApiDataResponse(LandlordApplicationResponseDto, { isArray: true })
    async findForUnit(@Req() req, @Param('publicId') publicId: string, @Response() res) {
        const result = await this.applicationsService.findForUnit(req.user.sub, publicId);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Post('applications/:publicId/approve')
    @ApiOperation({ summary: 'Approve an application' })
    @ApiDataResponse(MessageDataDto)
    async approve(@Req() req, @Param('publicId') publicId: string, @Response() res) {
        const result = await this.applicationsService.approve(req.user.sub, publicId);
        return ResponseFormat.successResponse(res, result, result.message);
    }

    @Post('applications/:publicId/reject')
    @ApiOperation({ summary: 'Reject an application' })
    @ApiDataResponse(MessageDataDto)
    async reject(@Req() req, @Param('publicId') publicId: string, @Response() res) {
        const result = await this.applicationsService.reject(req.user.sub, publicId);
        return ResponseFormat.successResponse(res, result, result.message);
    }

    @Post('applications/:publicId/end')
    @ApiOperation({ summary: 'End a tenancy' })
    @ApiDataResponse(MessageDataDto)
    async endTenancy(@Req() req, @Param('publicId') publicId: string, @Response() res) {
        const result = await this.applicationsService.endTenancy(req.user.sub, publicId, 'landlord');
        return ResponseFormat.successResponse(res, result, result.message);
    }

    @FeatureFlag(FeatureFlags.Reviews)
    @Post('applications/:publicId/review')
    @ApiOperation({ summary: 'Review the tenant for this application (behind the `reviews` feature flag)' })
    @ApiDataResponse(ReviewResponseDto)
    async createReview(@Req() req, @Param('publicId') publicId: string, @Body() dto: CreateReviewDto, @Response() res) {
        const result = await this.reviewsService.create(req.user.sub, publicId, 'landlord', dto);
        return ResponseFormat.successResponse(res, result, 'Review submitted');
    }

    @FeatureFlag(FeatureFlags.Reviews)
    @Patch('applications/:publicId/review')
    @ApiOperation({ summary: 'Edit your review (behind the `reviews` feature flag)' })
    @ApiDataResponse(ReviewResponseDto)
    async updateReview(@Req() req, @Param('publicId') publicId: string, @Body() dto: UpdateReviewDto, @Response() res) {
        const result = await this.reviewsService.update(req.user.sub, publicId, 'landlord', dto);
        return ResponseFormat.successResponse(res, result, 'Review updated');
    }

    @FeatureFlag(FeatureFlags.Reviews)
    @Get('tenants/:publicId/reviews')
    @ApiOperation({ summary: "A tenant's reviews from landlords, paginated (behind the `reviews` feature flag)" })
    @ApiDataResponse(ReviewPageResponseDto)
    async tenantReviews(@Param('publicId') publicId: string, @Query() query: ListReviewsQueryDto, @Response() res) {
        const result = await this.reviewsService.findForTenant(publicId, query);
        return ResponseFormat.successResponse(res, result, 'success');
    }
}
