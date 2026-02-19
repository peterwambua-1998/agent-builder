import {
    IsString,
    IsOptional,
    IsUUID,
    IsEnum,
    IsBoolean,
    IsDateString,
    IsArray,
    IsNotEmpty
} from 'class-validator';

export class CreateTicketResponseDto {
    @IsUUID(4, { message: 'Ticket ID must be a valid UUID' })
    ticket_id: string;

    @IsUUID(4, { message: 'Agent ID must be a valid UUID' })
    agent_id: string;

    @IsNotEmpty({ message: 'Response text is required' })
    @IsString({ message: 'Response text must be a string' })
    response_text: string;

    @IsEnum(
        [
            'internal_note',
            'customer_response',
            'status_update',
            'assignment_note',
            'escalation_note',
            'resolution_note'
        ],
        {
            message:
                'Response type must be one of: internal_note, customer_response, status_update, assignment_note, escalation_note, resolution_note'
        }
    )
    response_type: string;

    @IsOptional()
    @IsBoolean({ message: 'Is public must be a boolean' })
    is_public?: boolean;

    @IsOptional()
    @IsDateString(
        {},
        { message: 'Response date must be a valid ISO date string' }
    )
    response_date?: string;

    @IsOptional()
    @IsArray({ message: 'Attachments must be an array' })
    @IsString({ each: true, message: 'Each attachment must be a string' })
    attachments?: string[];

    @IsOptional()
    @IsUUID(4, { message: 'Parent response ID must be a valid UUID' })
    parent_response_id?: string;

    @IsOptional()
    @IsBoolean({ message: 'Requires customer action must be a boolean' })
    requires_customer_action?: boolean;

    @IsOptional()
    @IsDateString(
        {},
        { message: 'Customer response due must be a valid ISO date string' }
    )
    customer_response_due?: string;

    @IsOptional()
    metadata?: object;

    @IsOptional()
    @IsBoolean({ message: 'Is read by customer must be a boolean' })
    is_read_by_customer?: boolean;

    @IsOptional()
    @IsDateString(
        {},
        { message: 'Read by customer at must be a valid ISO date string' }
    )
    read_by_customer_at?: string;
}
