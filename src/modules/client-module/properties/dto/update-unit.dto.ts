import { ApiProperty } from "@nestjs/swagger";
import { IsArray, IsEnum, IsInt, IsNumber, IsOptional, IsPositive, Min } from "class-validator";
import { PropertyType, BuildingType, BedroomCount, Amenity } from "@prisma/client";

export class UpdateUnitDto {
    @ApiProperty({ enum: PropertyType, required: false })
    @IsOptional()
    @IsEnum(PropertyType)
    propertyType?: PropertyType;

    @ApiProperty({ enum: BuildingType, required: false })
    @IsOptional()
    @IsEnum(BuildingType)
    buildingType?: BuildingType;

    @ApiProperty({ enum: BedroomCount, required: false })
    @IsOptional()
    @IsEnum(BedroomCount)
    bedrooms?: BedroomCount;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsInt()
    @IsPositive()
    maxGuests?: number;

    @ApiProperty({ required: false, description: 'Only applicable to short_term units' })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    nightlyRate?: number;

    @ApiProperty({ required: false, description: 'Only applicable to short_term units' })
    @IsOptional()
    @IsInt()
    @Min(1)
    minimumStayNights?: number;

    @ApiProperty({ required: false, description: 'Only applicable to long_term units' })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    annualRent?: number;

    @ApiProperty({ enum: Amenity,isArray: true, required: false})
    @IsOptional()
    @IsArray()
    @IsEnum(Amenity,{ each: true})
    amenities?: Amenity[];

    @ApiProperty({required: false})
    @IsOptional()
    @IsInt()
    @IsPositive()
    bathrooms?: number

    @ApiProperty({required: false})
    @IsOptional()
    @IsPositive()
    squareFeet?: number
}
