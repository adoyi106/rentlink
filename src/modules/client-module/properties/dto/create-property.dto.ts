import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";

export class CreatePropertyDto {
    @ApiProperty({ required: false, example: 'Sunset Apartments' })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty({ required: false, example: '15 Adeola Odeku, Victoria Island, Lagos' })
    @IsOptional()
    @IsString()
    address?: string;
}
