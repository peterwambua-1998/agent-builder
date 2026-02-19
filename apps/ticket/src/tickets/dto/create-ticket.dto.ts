import {
    IsString,
    IsEmail,
    IsOptional,
    IsUUID,
    IsArray,
    IsDateString,
    IsNotEmpty,
    Length,
    IsBoolean,
    IsInt,
    Min,
    Max
} from 'class-validator';

export class CreateTicketDto {
    @IsOptional()
    @IsUUID(4, { message: 'User ID must be a valid UUID' })
    user_id?: string;

    @IsOptional()
    @IsUUID(4, { message: 'project ID must be a valid UUID' })
    project_id?: string;

    @IsOptional()
    @IsUUID(4, { message: 'Shift ID must be a valid UUID' })
    shift_id?: string;

    @IsOptional()
    @IsString({ message: 'Requester name must be a string' })
    requester_name?: string;

    @IsOptional()
    @IsString({ message: 'Requester phone must be a string' })
    requester_phone?: string;

    @IsOptional()
    @IsEmail({}, { message: 'Requester email must be a valid email address' })
    requester_email?: string;

    @IsNotEmpty({ message: 'Subject is required' })
    @IsString({ message: 'Subject must be a string' })
    subject: string;

    @IsNotEmpty({ message: 'Description is required' })
    @IsString({ message: 'Description must be a string' })
    description: string;

    @IsOptional()
    category_id?: string;

    @IsOptional()
    priority_id?: string;

    @IsOptional()
    @IsInt({ message: 'Status ID must be an integer' })
    status_id?: number;

    @IsOptional()
    @IsDateString(
        {},
        { message: 'First response date must be a valid ISO date string' }
    )
    first_response_at?: string;

    @IsOptional()
    @IsDateString(
        {},
        { message: 'Resolved date must be a valid ISO date string' }
    )
    resolved_at?: string;

    @IsOptional()
    @IsDateString(
        {},
        { message: 'Closed date must be a valid ISO date string' }
    )
    closed_at?: string;

    @IsOptional()
    @IsArray({ message: 'Attachments must be an array' })
    @IsString({ each: true, message: 'Each attachment must be a string' })
    attachments?: string[];

    @IsOptional()
    @IsString({ message: 'Remarks must be a string' })
    remarks?: string;

    @IsOptional()
    @IsString({ message: 'Internal notes must be a string' })
    internal_notes?: string;

    @IsOptional()
    @IsUUID(4, { message: 'Channel ID must be a valid UUID' })
    channel_id?: string;

    @IsOptional()
    assigned_to?: { id: string; name: string };

    @IsOptional()
    assigned_team?: { id: string; name: string };

    @IsOptional()
    due_date?: string;

    @IsOptional()
    @IsString({ message: 'Ticket number must be a string' })
    ticket_number?: string;

    @IsOptional()
    @IsInt({ message: 'Escalation count must be an integer' })
    @Min(0, { message: 'Escalation count must be at least 0' })
    escalation_count?: number;

    @IsOptional()
    @IsBoolean({ message: 'Is escalated must be a boolean' })
    is_escalated?: boolean;
}
