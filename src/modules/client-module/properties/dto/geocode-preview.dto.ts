import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

export class GeocodePreviewDto {
    @ApiProperty({ example: '15 Adeola Odeku, Victoria Island, Lagos' })
    @IsString()
    address!: string;
}
