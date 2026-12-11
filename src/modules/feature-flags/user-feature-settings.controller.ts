import { Body, Controller, Delete, Get, Param, Put, Req, Response } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Roles } from "src/shared/decorators/roles.decorator";
import { UserFeatureSettingsService } from "./user-feature-settings.service";
import { SystemUsers } from "src/shared/enum/users.enum";
import { ResponseFormat } from "src/shared/utils/ResponseFormat";
import { SetUserCategoryDto, SetUserFeatureDto } from "./dto/user-feature-setting.dto";
import { ApiDataResponse, ApiMessageResponse, ApiStandardErrors } from "src/shared/swagger/api-response.decorators";
import { BatchCountResponseDto } from "src/shared/swagger/envelope.dto";
import {
  EffectiveUserFeatureResponseDto,
  UserFeatureSettingResponseDto,
} from "./dto/responses/feature-flag.response.dto";

@ApiTags('Admin user features') @ApiBearerAuth('JWT')
@ApiStandardErrors({ roles: true })
@Roles(SystemUsers.Admin)
@Controller('admin/users/:publicId')
export class UserFeatureSettingsController {
  constructor(private readonly svc: UserFeatureSettingsService) {}

  @Get('features')
  @ApiOperation({ summary: "Every feature flag and whether it's on for this user" })
  @ApiDataResponse(EffectiveUserFeatureResponseDto, { isArray: true })
  async list(@Param('publicId') id: string, @Response() res) {
    return ResponseFormat.successResponse(res, await this.svc.listForUser(id), 'success');
  }

  @Put('features')
  @ApiOperation({ summary: 'Turn a feature on or off for this user' })
  @ApiDataResponse(UserFeatureSettingResponseDto)
  async set(@Param('publicId') id: string, @Body() dto: SetUserFeatureDto, @Req() req, @Response() res) {
    return ResponseFormat.successResponse(res, await this.svc.setFeature(id, dto, req.user.sub), 'Feature updated');
  }

  @Put('feature-categories')
  @ApiOperation({ summary: "Turn a whole category on or off for this user (only features with a saved setting)" })
  @ApiDataResponse(BatchCountResponseDto)
  async setCategory(@Param('publicId') id: string, @Body() dto: SetUserCategoryDto, @Req() req, @Response() res) {
    return ResponseFormat.successResponse(res, await this.svc.setCategory(id, dto, req.user.sub), 'Category updated');
  }

  @Delete('features/:featureName')
  @ApiOperation({ summary: "Remove the user's setting so the global flag applies again" })
  @ApiMessageResponse('Reset — the response has no `data`')
  async reset(@Param('publicId') id: string, @Param('featureName') f: string, @Response() res) {
    await this.svc.resetFeature(id, f);
    return ResponseFormat.successResponse(res, null, 'Feature reset to default');
  }
}
