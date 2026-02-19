import { IsEnum, IsString, IsOptional } from 'class-validator';
import { EventStatus } from './create-schedule-event.dto';

export class UpdateEventStatusDTO {
    @IsEnum(EventStatus)
    status: EventStatus;

    @IsString()
    @IsOptional()
    errorMsg?: string;
}
