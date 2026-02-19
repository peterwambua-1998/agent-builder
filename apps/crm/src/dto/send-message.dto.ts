import {
    IsString,
    IsOptional,
    IsEnum,
    IsBoolean,
    IsObject
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum MessageType {
    EMAIL = 'EMAIL',
    SMS = 'SMS',
    WHATSAPP = 'WHATSAPP',
    FACEBOOK = 'FACEBOOK'
}

export enum EmailTemplateType {
    WELCOME = 'welcome',
    FOLLOW_UP = 'follow_up',
    QUALIFICATION = 'qualification',
    CUSTOM = 'custom'
}

export class SendMessageDto {
    @ApiProperty({ enum: MessageType })
    @IsEnum(MessageType)
    messageType: MessageType;

    @ApiProperty()
    @IsString()
    subject: string;

    @ApiProperty()
    @IsString()
    body: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    isHtml?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    templateId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    templateVariables?: Record<string, any>;
}

export class SendEmailTemplateDto {
    @ApiProperty({ enum: EmailTemplateType })
    @IsEnum(EmailTemplateType)
    templateType: EmailTemplateType;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    customSubject?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    customBody?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    variables?: Record<string, any>;
}

export class SendCustomEmailDto {
    @ApiProperty()
    @IsString()
    subject: string;

    @ApiProperty()
    @IsString()
    body: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    isHtml?: boolean;
}
