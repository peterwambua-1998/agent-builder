import {
    IsString,
    IsObject,
    IsBoolean,
    IsNumber,
    IsOptional,
    IsArray
} from 'class-validator';

export class CreateRoutingRuleDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsNumber()
    priority: number;

    @IsOptional()
    @IsObject()
    conditions?: {
        category?: string[];
        priority?: string[];
        status?: string[];
        customFields?: Record<string, any>;
    };

    @IsObject()
    routing: {
        type: 'agent' | 'team' | 'round_robin' | 'skill_based';
        agentIds?: string[];
        teamIds?: string[];
        skillTags?: string[];
        fallbackAgentId?: string;
    };

    @IsOptional()
    @IsBoolean()
    useAI?: boolean;

    @IsOptional()
    @IsObject()
    aiConfig?: {
        enabled: boolean;
        minConfidence: number;
        categoryThreshold: number;
        useForInitialRoutingOnly: boolean;
    };

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
