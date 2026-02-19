import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsNumber,
    IsArray,
    IsUUID
} from 'class-validator';

export class CreateIntentDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsNumber()
    @IsNotEmpty()
    score: number;

    @IsUUID()
    @IsNotEmpty()
    agentId: string;

    @IsArray()
    @IsString({ each: true })
    phrases: string[];
}

export class UpdateIntentDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsNumber()
    score?: number;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    phrases?: string[];
}
