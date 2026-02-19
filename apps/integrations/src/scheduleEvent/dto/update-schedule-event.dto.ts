import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateScheduleEventDTO } from './create-schedule-event.dto';
import { IsNumber, IsNotEmpty } from 'class-validator';

export class UpdateScheduleEventDTO extends PartialType(
    OmitType(CreateScheduleEventDTO, ['userId'] as const)
) {}
