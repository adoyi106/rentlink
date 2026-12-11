import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsObject, IsOptional, IsString } from "class-validator";
import { NotificationChannel } from "@prisma/client";

export class SendNotificationDto {
    @ApiProperty({ enum: NotificationChannel, example: NotificationChannel.email })
    @IsEnum(NotificationChannel)
    channel!: NotificationChannel;

    @ApiProperty()
    @IsString()
    userId!: string;

    @ApiProperty({ required: false, description: 'Email address / phone number, channel-dependent' })
    @IsOptional()
    @IsString()
    to?: string;

    @ApiProperty()
    @IsString()
    title!: string;

    @ApiProperty()
    @IsString()
    body!: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsObject()
    templateData?: Record<string, unknown>;
}
