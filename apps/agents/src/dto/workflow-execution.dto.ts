import {
    IsNotEmpty,
    IsString,
    IsUUID,
    IsOptional,
    IsEnum,
    IsDate
} from 'class-validator';

// Start Execution DTOs
export class StartExecutionDto {
    @IsNotEmpty()
    @IsUUID()
    agentId: string;

    @IsOptional()
    @IsUUID()
    workflowId?: string;

    @IsNotEmpty()
    @IsString()
    userId: string;

    @IsNotEmpty()
    @IsUUID()
    projectId: string;

    @IsOptional()
    @IsString()
    sessionId?: string;

    @IsOptional()
    metadata?: any;
}

// Complete Execution DTOs
export class CompleteExecutionDto {
    @IsNotEmpty()
    @IsUUID()
    executionId: string;

    @IsNotEmpty()
    @IsEnum(['completed', 'error', 'abandoned'])
    status: 'completed' | 'error' | 'abandoned';

    @IsOptional()
    @IsString()
    errorMessage?: string;
}

// Track Node Execution DTOs
export class TrackNodeExecutionDto {
    @IsNotEmpty()
    @IsUUID()
    executionId: string;

    @IsNotEmpty()
    @IsString()
    nodeId: string;

    @IsNotEmpty()
    @IsString()
    nodeType: string;

    @IsOptional()
    @IsDate()
    timestamp?: Date;
}

// Execution Response DTO
export class ExecutionResponseDto {
    id: string;
    agentId: string;
    workflowId?: string;
    sessionId: string;
    userId: string;
    projectId: string;
    status: 'running' | 'completed' | 'error' | 'abandoned';
    startedAt: Date;
    completedAt?: Date;
    executionPath: any[];
    metadata: any;
    errorMessage?: string;
    createdAt: Date;
    updatedAt: Date;
}

// Execution Stats DTO
export class ExecutionStatsDto {
    totalConversations: number;
    runningConversations: number;
    completedConversations: number;
    errorConversations: number;
    abandonedConversations: number;
    averageDuration?: number;
    totalMessages: number;
}
