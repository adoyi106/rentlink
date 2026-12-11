import { Body, Controller, Get, Param, Patch, Post, Req, Response } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApplicationsService } from "./applications.service";
import { ReviewsService } from "./reviews.service";
import { CreateApplicationDto } from "./dto/create-application.dto";
import { CreateReviewDto, UpdateReviewDto } from "./dto/review.dto";
import { ResponseFormat } from "src/shared/utils/ResponseFormat";
import { Roles } from "src/shared/decorators/roles.decorator";
import { SystemUsers } from "src/shared/enum/users.enum";
import { FeatureFlag } from "src/shared/decorators/feature-flag.decorator";
import { FeatureFlags } from "src/shared/enum/feature-flags.enum";
import { ApiDataResponse, ApiStandardErrors } from "src/shared/swagger/api-response.decorators";
import { MessageDataDto } from "src/shared/swagger/envelope.dto";
import { ApplicationResponseDto, TenantApplicationResponseDto } from "./dto/responses/application.response.dto";
import { ReviewResponseDto } from "./dto/responses/review.response.dto";

@ApiTags('Tenant applications')
@ApiBearerAuth('JWT')
@ApiStandardErrors({ roles: true })
@Roles(SystemUsers.Tenant)
@Controller('tenant')
export class TenantApplicationsController {
    constructor(
        private readonly applicationsService: ApplicationsService,
        private readonly reviewsService: ReviewsService,
    ) {}

    @Post('units/:publicId/applications')
    @ApiOperation({ summary: 'Apply for a published unit' })
    @ApiDataResponse(ApplicationResponseDto)
    async create(@Req() req, @Param('publicId') publicId: string, @Body() dto: CreateApplicationDto, @Response() res) {
        const result = await this.applicationsService.create(req.user.sub, publicId, dto);
        return ResponseFormat.successResponse(res, result, 'Application submitted');
    }

    @Get('applications')
    @ApiOperation({ summary: "The signed-in tenant's applications" })
    @ApiDataResponse(TenantApplicationResponseDto, { isArray: true })
    async findMine(@Req() req, @Response() res) {
        const result = await this.applicationsService.findMine(req.user.sub);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Post('applications/:publicId/end')
    @ApiOperation({ summary: 'End your tenancy' })
    @ApiDataResponse(MessageDataDto)
    async endTenancy(@Req() req, @Param('publicId') publicId: string, @Response() res) {
        const result = await this.applicationsService.endTenancy(req.user.sub, publicId, 'tenant');
        return ResponseFormat.successResponse(res, result, result.message);
    }

    @FeatureFlag(FeatureFlags.Reviews)
    @Post('applications/:publicId/review')
    @ApiOperation({ summary: 'Review the unit for this application (behind the `reviews` feature flag)' })
    @ApiDataResponse(ReviewResponseDto)
    async createReview(@Req() req, @Param('publicId') publicId: string, @Body() dto: CreateReviewDto, @Response() res) {
        const result = await this.reviewsService.create(req.user.sub, publicId, 'tenant', dto);
        return ResponseFormat.successResponse(res, result, 'Review submitted');
    }

    @FeatureFlag(FeatureFlags.Reviews)
    @Patch('applications/:publicId/review')
    @ApiOperation({ summary: 'Edit your review (behind the `reviews` feature flag)' })
    @ApiDataResponse(ReviewResponseDto)
    async updateReview(@Req() req, @Param('publicId') publicId: string, @Body() dto: UpdateReviewDto, @Response() res) {
        const result = await this.reviewsService.update(req.user.sub, publicId, 'tenant', dto);
        return ResponseFormat.successResponse(res, result, 'Review updated');
    }
}
