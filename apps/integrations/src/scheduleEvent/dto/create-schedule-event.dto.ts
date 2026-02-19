import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsEnum,
    IsObject,
    IsNumber
} from 'class-validator';
import { Type } from 'class-transformer';

export enum EventStatus {
    PENDING = 'pending',
    COMPLETED = 'completed',
    FAILED = 'failed'
}

export class EventDataDTO {
    @IsString()
    @IsNotEmpty()
    eventType: string;

    @IsObject()
    @IsNotEmpty()
    payload: Record<string, any>;
}

export class CreateScheduleEventDTO {
    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsString()
    @IsNotEmpty()
    eventType: string;

    @IsObject()
    @IsNotEmpty()
    payload: Record<string, any>;

    @IsNotEmpty()
    @IsNumber()
    scheduledTime: number;

    @IsEnum(EventStatus)
    @IsOptional()
    status?: EventStatus = EventStatus.PENDING;

    @IsString()
    @IsOptional()
    errorInfo?: string;
}
