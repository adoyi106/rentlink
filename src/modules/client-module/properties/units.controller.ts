import {
    Body,
    Controller,
    Delete,
    FileTypeValidator,
    MaxFileSizeValidator,
    Param,
    ParseFilePipe,
    Patch,
    Post,
    Req,
    Response,
    UploadedFile,
    UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { UnitsService } from "./units.service";
import { UpdateUnitDto } from "./dto/update-unit.dto";
import { CreateFeeDto } from "./dto/create-fee.dto";
import { UploadUnitMediaDto } from "./dto/upload-unit-media.dto";
import { ResponseFormat } from "src/shared/utils/ResponseFormat";
import { Roles } from "src/shared/decorators/roles.decorator";
import { SystemUsers } from "src/shared/enum/users.enum";
import { ApiDataResponse, ApiStandardErrors } from "src/shared/swagger/api-response.decorators";
import { MessageDataDto } from "src/shared/swagger/envelope.dto";
import {
    ListingFeeResponseDto,
    ListingMediaUploadResponseDto,
    UnitResponseDto,
} from "./dto/responses/unit.response.dto";

@ApiTags('Landlord units')
@ApiBearerAuth('JWT')
@ApiStandardErrors({ roles: true })
@Roles(SystemUsers.Landlord)
@Controller('units')
export class UnitsController {
    constructor(private readonly unitsService: UnitsService) {}

    @Patch(':publicId')
    @ApiOperation({ summary: 'Update a unit' })
    @ApiDataResponse(UnitResponseDto)
    async update(@Req() req, @Param('publicId') publicId: string, @Body() dto: UpdateUnitDto, @Response() res) {
        const result = await this.unitsService.update(req.user.sub, publicId, dto);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Post(':publicId/publish')
    @ApiOperation({ summary: 'Publish a unit (requires KYC and a complete listing)' })
    @ApiDataResponse(UnitResponseDto)
    async publish(@Req() req, @Param('publicId') publicId: string, @Response() res) {
        const result = await this.unitsService.publish(req.user.sub, publicId);
        return ResponseFormat.successResponse(res, result, 'Unit published');
    }

    @Post(':publicId/fees')
    @ApiOperation({ summary: 'Add a fee to a unit' })
    @ApiDataResponse(ListingFeeResponseDto)
    async addFee(@Req() req, @Param('publicId') publicId: string, @Body() dto: CreateFeeDto, @Response() res) {
        const result = await this.unitsService.addFee(req.user.sub, publicId, dto);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Delete(':publicId/fees/:feeId')
    @ApiOperation({ summary: 'Remove a fee' })
    @ApiDataResponse(MessageDataDto)
    async removeFee(@Req() req, @Param('publicId') publicId: string, @Param('feeId') feeId: string, @Response() res) {
        const result = await this.unitsService.removeFee(req.user.sub, publicId, feeId);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Post(':publicId/media')
    @ApiOperation({ summary: 'Upload an image or video (JPG/PNG/MP4/MOV, max 100 MB)' })
    @ApiDataResponse(ListingMediaUploadResponseDto)
    @UseInterceptors(FileInterceptor('file'))
    async uploadMedia(
        @Req() req,
        @Param('publicId') publicId: string,
        @Body() dto: UploadUnitMediaDto,
        @UploadedFile(new ParseFilePipe({
            validators: [
                new MaxFileSizeValidator({ maxSize: 100 * 1024 * 1024 }),
                new FileTypeValidator({ fileType: /(jpg|jpeg|png|mp4|mov|quicktime)$/ }),
            ],
        })) file: Express.Multer.File,
        @Response() res,
    ) {
        const result = await this.unitsService.uploadMedia(req.user.sub, publicId, dto.type, file);
        return ResponseFormat.successResponse(res, result, 'success');
    }

    @Delete(':publicId/media/:mediaId')
    @ApiOperation({ summary: 'Remove a media item' })
    @ApiDataResponse(MessageDataDto)
    async removeMedia(@Req() req, @Param('publicId') publicId: string, @Param('mediaId') mediaId: string, @Response() res) {
        const result = await this.unitsService.removeMedia(req.user.sub, publicId, mediaId);
        return ResponseFormat.successResponse(res, result, 'success');
    }
}
