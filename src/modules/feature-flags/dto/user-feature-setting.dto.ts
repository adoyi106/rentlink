import { ApiProperty } from "@nestjs/swagger";
import {  IsBoolean, isEnum, IsEnum } from "class-validator";
import { FeatureFlag } from "src/shared/decorators/feature-flag.decorator";
import { FEATURE_CATEGORY, FeatureCategory, FeatureFlags } from "src/shared/enum/feature-flags.enum";

export class SetUserFeatureDto {
    @ApiProperty({enum: FeatureFlags})
     @IsEnum(FeatureFlags) 
     featureName!: FeatureFlags;

    @ApiProperty()
     @IsBoolean() 
     isEnabled!: boolean;

}
export class SetUserCategoryDto {
    @ApiProperty({enum: FeatureCategory}) 
    @IsEnum(FeatureCategory) 
    categoryName!: FeatureCategory;

    @ApiProperty() 
    @IsBoolean() 
    categoryEnabled!: boolean;
}