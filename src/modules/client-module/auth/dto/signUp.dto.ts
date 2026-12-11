import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsEmail, IsIn, IsOptional, IsString, IsStrongPassword, Matches, MinLength} from "class-validator";
import { Match } from "src/shared/decorators/match.decorator";
import { IsValidPhoneFormat } from "src/shared/decorators/phone-format.decorator";
import { SystemUsers } from "src/shared/enum/users.enum";

const NAME_PATTERN = /^[A-Za-z]+([ '-][A-Za-z]+)*$/;

export class SignUpDto {
    @ApiProperty({example: 'Doe'})
    @IsString({message: 'provide a first name'})
    @MinLength(2, {message: 'First name must be at least 2 characters long'})
    @Matches(NAME_PATTERN, {message: 'First name can only contain letters, hyphens, and apostrophes'})
    @Transform(({value})=> typeof value === 'string' ? value.trim() : value)
    firstName!: string;

    @ApiProperty({example:'John'})
    @IsString({message:" Last name must be provided"})
    @MinLength(2, {message: 'Last name must be at least 2 characters long'})
    @Matches(NAME_PATTERN, {message: 'Last name can only contain letters, hyphens, and apostrophes'})
     @Transform(({value})=> typeof value === 'string' ? value.trim() : value)
    
    lastName!: string;

    @ApiProperty({example:'johndoe@gmail.com'})
    @IsEmail()
    email!: string;

    @ApiProperty({example: 'Password123!'})
    @IsString({message: 'Password must be provided'})
    @IsStrongPassword(
        { minLength: 8, minLowercase: 1, minUppercase: 1, minNumbers: 1, minSymbols: 1 },
        {message: 'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character'},
    )
    password!: string;

    @ApiProperty({example: 'Password123!'})
    @IsString({message: 'Password must be provided'})
    @IsStrongPassword({ minLength: 8, minLowercase: 1, minUppercase: 1, minNumbers: 1, minSymbols: 1 })
    @Match('password', {message: 'Passwords doesnot match'})
    passwordConfirm!: string;


    @ApiProperty({example: 'landlord'})
    @IsOptional()
    @IsIn([SystemUsers.Landlord, SystemUsers.Tenant], {message: 'role must be landlord or tenant'})
    role?: SystemUsers;

    @ApiProperty({example: '+234'})
    @Matches(/^\+\d{2,4}$/, {message: "Country code must start with '+' and be followed by 2 to 4 digits (e.g., +234, +1234)"})
    countryCode!: string;

    @ApiProperty({example: '908734589'})
    @IsValidPhoneFormat()
    phone!: string
}