import { IsArray, IsNumber, IsOptional, IsPositive, IsString, IsUUID } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';


export class CreateTicketPromptDto {
    @IsString()
    recommendationPrompt: string;

    @IsString()
    enhancementPrompt?: string;

    @IsString()
    analysisPrompt?: string;

    @IsString()
    tone?: string;

    @IsUUID()
    project_id: string;

    @IsUUID()
    @IsOptional()
    user_id: string;

    @IsString()
    @IsOptional()
    modelName?: string;

    @IsNumber()
    @IsPositive()
    @IsOptional()
    temperature?: number = 0.7;

    @IsNumber()
    @IsPositive()
    @IsOptional()
    maxTokens?: number = 2048;

    @IsArray()
    @IsOptional()
    knowledgeBaseIds?: string[];

}

export class UpdateTicketPromptDto extends PartialType(
    CreateTicketPromptDto,
) { }
