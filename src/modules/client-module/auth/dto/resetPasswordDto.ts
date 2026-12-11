import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsStrongPassword } from "class-validator";
import { Match } from "src/shared/decorators/match.decorator";

export class ResetPasswordDto{
    @ApiProperty({ description: 'The publicId returned by verify-forgot-password-otp' })
    @IsString()
    userId!: string;

    @ApiProperty({
        description: 'The new password for the user',
        example: 'NewStrongP@ssw0rd',
    })
    @IsStrongPassword(
        { minLength: 8, minLowercase: 1, minUppercase: 1, minNumbers: 1, minSymbols: 1 },
        {message: 'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character'},
    )
    newPassword!: string;

    @ApiProperty({
        description: 'Must match newPassword',
        example: 'NewStrongP@ssw0rd',
    })
    @IsString()
    @Match('newPassword', { message: 'confirmPassword must match newPassword' })
    confirmPassword!: string;
}
