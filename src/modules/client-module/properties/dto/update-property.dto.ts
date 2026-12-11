import { ApiProperty } from "@nestjs/swagger";
import { IsLatitude, IsLongitude, IsOptional, IsString } from "class-validator";

export class UpdatePropertyDto {
    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    address?: string;

    @ApiProperty({ required: false, description: 'If omitted and address is set, the address is geocoded automatically' })
    @IsOptional()
    @IsLatitude()
    latitude?: number;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsLongitude()
    longitude?: number;
}
