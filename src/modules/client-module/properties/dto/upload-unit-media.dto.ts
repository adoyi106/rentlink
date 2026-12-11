import { ApiProperty } from "@nestjs/swagger";
import { IsIn } from "class-validator";

export class UploadUnitMediaDto {
    @ApiProperty({ enum: ['image', 'video'] })
    @IsIn(['image', 'video'])
    type!: 'image' | 'video';
}
