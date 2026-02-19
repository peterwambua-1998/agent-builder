import {
    IsString,
    IsOptional,
    IsUUID,
    IsInt,
    Min,
    Max,
    IsEnum,
    IsEmail,
    IsBoolean,
    IsDateString
} from 'class-validator';

export class CreateTicketFeedbackDto {
    @IsUUID(4, { message: 'Ticket ID must be a valid UUID' })
    ticket_id: string;

    @IsOptional()
    satisfaction_rating?: number | null;

    @IsOptional()
    @IsString({ message: 'Feedback text must be a string' })
    feedback_text?: string;

    @IsOptional()
    @IsEnum(
        [
            'resolution',
            'service',
            'communication',
            'speed',
            'general',
            'service_quality',
            'response_time',
            'agent_performance',
            'overall_experience'
        ],
        {
            message:
                'Feedback type must be one of: resolution, service, communication, speed, general, service_quality, response_time, agent_performance, overall_experience'
        }
    )
    feedback_type?: string;

    @IsOptional()
    @IsDateString(
        {},
        { message: 'Feedback date must be a valid ISO date string' }
    )
    feedback_date?: string;

    @IsOptional()
    @IsEmail({}, { message: 'Customer email must be a valid email address' })
    customer_email?: string;

    @IsOptional()
    @IsString({ message: 'Customer name must be a string' })
    customer_name?: string;

    @IsOptional()
    @IsBoolean({ message: 'Is public must be a boolean' })
    is_public?: boolean;

    @IsOptional()
    metadata?: object;

    @IsOptional()
    attachments?: object;
}
