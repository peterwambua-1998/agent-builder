// outlook-webhook.dto.ts
import { Type } from 'class-transformer';
import {
    IsArray,
    IsISO8601,
    IsOptional,
    IsString,
    ValidateNested
} from 'class-validator';

export class ResourceDataDto {
    @IsString()
    '@odata.type': string;

    @IsString()
    '@odata.id': string;

    @IsString()
    '@odata.etag': string;

    @IsString()
    id: string;
}

export class OutlookNotificationDto {
    @IsString()
    id: string;

    @IsString()
    subscriptionId: string;

    @IsISO8601()
    subscriptionExpirationDateTime: string;

    @IsString()
    clientState: string;

    @IsString()
    changeType: string;

    @IsString()
    resource: string;

    @IsString()
    tenantId: string;

    @ValidateNested()
    @Type(() => ResourceDataDto)
    resourceData: ResourceDataDto;
}

export class OutlookWebhookPayloadDto {
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => OutlookNotificationDto)
    value: OutlookNotificationDto[];
}
