import { IsNotEmpty, IsNumber, IsOptional, IsBoolean } from 'class-validator';

export class CreateNotificationPreferenceDto {
    @IsNotEmpty()
    @IsNumber()
    subscriber_id: number;

    @IsOptional()
    @IsBoolean()
    email_notifications?: boolean;

    @IsOptional()
    @IsBoolean()
    app_notifications?: boolean;

    @IsOptional()
    notification_settings?: object;
}
