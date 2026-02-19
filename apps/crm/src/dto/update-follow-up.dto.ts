import {
    IsString,
    IsEnum,
    IsDateString,
    IsOptional,
    IsNumber
} from 'class-validator';
import {
    FollowUpChannel,
    FollowUpPriority,
    FollowUpStatus
} from '../models/lead-follow-up.model';

export class UpdateFollowUpDto {
    @IsOptional()
    @IsEnum(FollowUpChannel)
    channel?: FollowUpChannel;

    @IsOptional()
    @IsDateString()
    scheduledDate?: string;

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
    @IsEnum(FollowUpStatus)
    status?: FollowUpStatus;

    @IsOptional()
    @IsString()
    completionNotes?: string;

    @IsOptional()
    completedAt?: Date;
}
