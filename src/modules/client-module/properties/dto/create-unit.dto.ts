import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsString } from "class-validator";
import { ListingType } from "@prisma/client";

export class CreateUnitDto {
    @ApiProperty({ example: 'A1' })
    @IsString()
    label!: string;

    @ApiProperty({ enum: ListingType })
    @IsEnum(ListingType)
    listingType!: ListingType;
}
