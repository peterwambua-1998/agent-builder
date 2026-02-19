import {
    IsNotEmpty,
    IsString,
    IsUUID,
    IsOptional,
    IsEnum,
    IsObject,
    IsNumber,
    IsDate,
    IsBoolean
} from 'class-validator';

// Save Message DTOs
export class SaveMessageDto {
    @IsNotEmpty()
    @IsUUID()
    executionId: string;

    @IsNotEmpty()
    @IsEnum(['bot', 'user'])
    role: 'bot' | 'user';

    @IsNotEmpty()
    content: any;

    @IsNotEmpty()
    @IsString()
    componentType: string;

    @IsOptional()
    @IsString()
    nodeId?: string;

    @IsOptional()
    @IsString()
    nodeType?: string;

    @IsOptional()
    metadata?: any;
}

export class MessageResponseDto {
    id: string;
    executionId: string;
    sequenceNumber: number;
    role: 'bot' | 'user';
    content: any;
    componentType: string;
    nodeId?: string;
    nodeType?: string;
    metadata: any;
    timestamp: Date;
}

// Save Variable Snapshot DTOs
export class SaveVariableSnapshotDto {
    @IsNotEmpty()
    @IsUUID()
    executionId: string;

    @IsOptional()
    @IsUUID()
    messageId?: string;

    @IsOptional()
    @IsUUID()
    variableId?: string;

    @IsNotEmpty()
    @IsString()
    variableName: string;

    @IsNotEmpty()
    value: any;

    @IsNotEmpty()
    @IsEnum([
        'user_input',
        'cart_update',
        'form_submission',
        'ai_response',
        'system'
    ])
    captureReason:
        | 'user_input'
        | 'cart_update'
        | 'form_submission'
        | 'ai_response'
        | 'system';
}

export class VariableSnapshotResponseDto {
    id: string;
    executionId: string;
    messageId?: string;
    variableId?: string;
    variableName: string;
    value: any;
    capturedAt: Date;
    captureReason:
        | 'user_input'
        | 'cart_update'
        | 'form_submission'
        | 'ai_response'
        | 'system';
    variableType?: 'system' | 'user';
}

// Get Conversations Filter DTOs
export class GetConversationsFilterDto {
    @IsNotEmpty()
    @IsUUID()
    agentId: string;

    @IsNotEmpty()
    @IsUUID()
    projectId: string;

    @IsOptional()
    @IsEnum(['running', 'completed', 'error', 'abandoned'])
    status?: 'running' | 'completed' | 'error' | 'abandoned';

    @IsOptional()
    @IsString()
    userId?: string;

    @IsOptional()
    @IsDate()
    startDate?: Date;

    @IsOptional()
    @IsDate()
    endDate?: Date;

    @IsOptional()
    @IsNumber()
    page?: number;

    @IsOptional()
    @IsNumber()
    limit?: number;
}

// Conversation Details DTO
export class ConversationDetailsDto {
    execution: any;
    messages: MessageResponseDto[];
    variableSnapshots: VariableSnapshotResponseDto[];
    stats: {
        totalMessages: number;
        duration?: number;
        nodesExecuted: number;
    };
}

// Export DTO
export class ExportConversationDto {
    @IsNotEmpty()
    @IsUUID()
    executionId: string;

    @IsNotEmpty()
    @IsEnum(['json', 'csv'])
    format: 'json' | 'csv';
}
