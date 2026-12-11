import { Body, Controller, Post, Response } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignUpDto } from './dto/signUp.dto';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { ResponseFormat } from 'src/shared/utils/ResponseFormat';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LoginDto } from './dto/login.dto';
import { Public } from 'src/shared/decorators/public.decorator';
import { RefreshTokenDto } from './dto/refreshTokenDto';
import { ForgotPasswordDto } from './dto/forgotPasswordDto';
import { ResetPasswordDto } from './dto/resetPasswordDto';
import { VerifyRegistrationOtpDto } from './dto/verifyRegistrationOtpDto';
import { VerifyForgotPasswordOtpDto } from './dto/verifyForgotPasswordOtpDto';
import { ApiDataResponse, ApiStandardErrors } from 'src/shared/swagger/api-response.decorators';
import { MessageDataDto } from 'src/shared/swagger/envelope.dto';
import {
    AuthSessionResponseDto,
    SignupResponseDto,
    VerifyForgotPasswordOtpResponseDto,
} from './dto/responses/auth.response.dto';

@ApiTags('Auth')
@ApiStandardErrors()
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService){}


    @Public()
    @Post('signup')
    @ApiOperation({ summary: 'Register a new user' })
    @ApiDataResponse(SignupResponseDto, { description: 'User created; an OTP was sent to verify the account' })
async signUp(@Response() res, @Body() signUpDto: SignUpDto){
   const response = await this.authService.register(signUpDto)
    if(!response) {
        throw new AppError(ErrorCode.BadRequest, 'request failed')

    }
    return ResponseFormat.successResponse(res, response, 'Success')
}


@Public()
@Post('verify-registration-otp')
@ApiOperation({ summary: 'Verify the OTP sent at signup and complete registration' })
@ApiDataResponse(AuthSessionResponseDto, { description: 'Account verified and signed in' })
async verifyRegistrationOtp(@Response() res, @Body() dto: VerifyRegistrationOtpDto){
    const response = await this.authService.verifyRegistrationOtp(dto)
    return ResponseFormat.successResponse(res, response, 'Account verified')
}


@Public()
@Post('signin')
@ApiOperation({ summary: 'Sign in a user' })
  @ApiBody({ type: LoginDto })
  @ApiDataResponse(AuthSessionResponseDto, { description: 'User successfully authenticated' })
async signIn(@Response() res, @Body() signIn: LoginDto){
    const response = await this.authService.login(signIn)
      if(!response) {
        throw new AppError(ErrorCode.BadRequest, 'login failed')

    }
    return ResponseFormat.successResponse(res, response, 'successful')
}


@Post('refresh-token')
@Public()
@ApiOperation({ summary: 'Exchange a refresh token for a new access token (the refresh token is rotated)' })
@ApiDataResponse(AuthSessionResponseDto, { description: 'New tokens issued' })
async refreshToken(@Body() refreshToken: RefreshTokenDto, @Response() res){
    const response = await this.authService.refreshToken(refreshToken)
return ResponseFormat.successResponse(res, response, 'Token refreshed')
}

@Post('logout')
@Public()
@ApiOperation({ summary: 'Log out the current device/session' })
@ApiDataResponse(MessageDataDto)
async logout(@Body() dto: RefreshTokenDto, @Response() res){
    const response = await this.authService.logout(dto);
    return ResponseFormat.successResponse(res, response, 'Logged out successfully')
}

@Post('forgotPassword')
@Public()
@ApiOperation({ summary: 'Send a password-reset OTP to the user' })
@ApiDataResponse(MessageDataDto)
async forgotPassword(@Body() dto: ForgotPasswordDto, @Response() res){
    const response = await this.authService.forgotPassword(dto);
    return ResponseFormat.successResponse(res, response, 'success')
}

@Public()
@Post('verify-forgot-password-otp')
@ApiOperation({ summary: 'Verify the OTP sent for password reset' })
@ApiDataResponse(VerifyForgotPasswordOtpResponseDto)
async verifyForgotPasswordOtp(@Body() dto: VerifyForgotPasswordOtpDto, @Response() res){
    const response = await this.authService.verifyForgotPasswordOtp(dto);
    return ResponseFormat.successResponse(res, response, 'OTP verified')
}

@Post('resetPassword')
@Public()
@ApiOperation({ summary: 'Set a new password after OTP verification' })
@ApiDataResponse(MessageDataDto)
async resetPassword(@Body() resetData: ResetPasswordDto, @Response() res){
    const response = await this.authService.resetPassword(resetData);
    return ResponseFormat.successResponse(res, response, 'Password reset successfully')
}

}
