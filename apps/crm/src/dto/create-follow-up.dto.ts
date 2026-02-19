import {
    IsString,
    IsEnum,
    IsDateString,
    IsOptional,
    IsNumber,
    IsUUID
} from 'class-validator';
import {
    FollowUpChannel,
    FollowUpPriority
} from '../models/lead-follow-up.model';

export class CreateFollowUpDto {
    @IsUUID()
    leadId: string;

    @IsUUID()
    assignedTo: string;

    @IsEnum(FollowUpChannel)
    channel: FollowUpChannel;

    @IsDateString()
    scheduledDate: string;

    @IsOptional()
    @IsNumber()
    reminderMinutes?: number;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsOptional()
    @IsEnum(FollowUpPriority)
    priority?: FollowUpPriority;

    @IsOptional()
    @IsString()
    expectedOutcome?: string;

    @IsOptional()
    @IsUUID()
    createdBy?: string;
}
