import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNumber, IsPositive, IsString } from "class-validator";
import { FeeFrequency } from "@prisma/client";

export class CreateFeeDto {
    @ApiProperty({ example: 'Service charge' })
    @IsString()
    name!: string;

    @ApiProperty()
    @IsNumber()
    @IsPositive()
    amount!: number;

    @ApiProperty({ enum: FeeFrequency })
    @IsEnum(FeeFrequency)
    frequency!: FeeFrequency;
}
