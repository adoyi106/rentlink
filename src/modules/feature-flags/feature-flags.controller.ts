import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Response,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FeatureFlagsService } from './feature-flags.service';
import {
  CreateFeatureFlagDto,
  ToggleFeatureFlagDto,
} from './dto/feature-flag.dto';
import { ResponseFormat } from 'src/shared/utils/ResponseFormat';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { SystemUsers } from 'src/shared/enum/users.enum';
import { ApiDataResponse, ApiStandardErrors } from 'src/shared/swagger/api-response.decorators';
import { FeatureFlagResponseDto } from './dto/responses/feature-flag.response.dto';

@ApiTags('Admin feature flags')
@ApiBearerAuth('JWT')
@ApiStandardErrors({ roles: true })
@Roles(SystemUsers.Admin)
@Controller('admin/feature-flags')
export class FeatureFlagsController {
  constructor(private readonly featureFlagsService: FeatureFlagsService) {}

  @Get()
  @ApiOperation({ summary: 'All feature flags, by name' })
  @ApiDataResponse(FeatureFlagResponseDto, { isArray: true })
  async findAll(@Response() res) {
    const result = await this.featureFlagsService.findAll();
    return ResponseFormat.successResponse(res, result, 'success');
  }

  @Post()
  @ApiOperation({ summary: 'Create a feature flag' })
  @ApiDataResponse(FeatureFlagResponseDto)
  async create(@Body() dto: CreateFeatureFlagDto, @Response() res) {
    const result = await this.featureFlagsService.create(dto);
    return ResponseFormat.successResponse(res, result, 'Feature flag created');
  }

  @Patch(':name')
  @ApiOperation({ summary: 'Turn a feature flag on or off globally' })
  @ApiDataResponse(FeatureFlagResponseDto)
  async toggle(
    @Param('name') name: string,
    @Body() dto: ToggleFeatureFlagDto,
    @Response() res,
  ) {
    const result = await this.featureFlagsService.setEnabled(
      name,
      dto.isEnabled,
    );
    return ResponseFormat.successResponse(res, result, 'Feature flag updated');
  }
}
