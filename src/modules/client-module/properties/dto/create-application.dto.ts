import { ApiProperty } from "@nestjs/swagger";
import { IsDateString, IsOptional, IsString } from "class-validator";

export class CreateApplicationDto {
    @ApiProperty({ required: false, description: 'Required for short_term units' })
    @IsOptional()
    @IsDateString()
    checkIn?: string;

    @ApiProperty({ required: false, description: 'Required for short_term units' })
    @IsOptional()
    @IsDateString()
    checkOut?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    message?: string;
}
