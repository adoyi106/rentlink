import { Body, Controller, Get, MaxFileSizeValidator, ParseFilePipe, FileTypeValidator, Post, Req, Response, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { KycService } from './kyc.service';
import { SubmitKycVerificationDto } from './dto/submit-kyc-verification.dto';
import { UploadKycImageDto } from './dto/upload-kyc-image.dto';
import { ResponseFormat } from 'src/shared/utils/ResponseFormat';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, ApiStandardErrors } from 'src/shared/swagger/api-response.decorators';
import {
  KycStatusItemResponseDto,
  KycUploadResponseDto,
  KycVerificationResponseDto,
} from './dto/responses/kyc.response.dto';


@ApiTags('KYC')
@ApiBearerAuth('JWT')
@ApiStandardErrors()
@Controller('kyc')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @Post('upload-image')
  @ApiOperation({ summary: 'Upload one KYC image (JPG/PNG, max 5 MB) and get its storage key' })
  @ApiDataResponse(KycUploadResponseDto)
  @UseInterceptors(FileInterceptor('image'))
  async uploadImage(
    @Req() req,
    @Body() dto: UploadKycImageDto,
    @UploadedFile(new ParseFilePipe({
      validators: [
        new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }),
        new FileTypeValidator({ fileType: /(jpg|jpeg|png)$/ }),
      ],
    })) file: Express.Multer.File,
    @Response() res,
  ) {
    const result = await this.kycService.uploadImage(req.user.sub, dto.slot, file);
    return ResponseFormat.successResponse(res, result, 'success');
  }

  @Post('verify')
  @ApiOperation({ summary: 'Submit identity details and uploaded images for verification' })
  @ApiDataResponse(KycVerificationResponseDto)
  async verify(@Req() req, @Body() dto: SubmitKycVerificationDto, @Response() res) {
    const result = await this.kycService.submitVerification(req.user.sub, dto);
    return ResponseFormat.successResponse(res, result, 'success');
  }

  @Get('status')
  @ApiOperation({ summary: "The user's verification attempts, newest first" })
  @ApiDataResponse(KycStatusItemResponseDto, { isArray: true })
  async status(@Req() req, @Response() res) {
    const result = await this.kycService.getStatus(req.user.sub);
    return ResponseFormat.successResponse(res, result, 'success');
  }
}
