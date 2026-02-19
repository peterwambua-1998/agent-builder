import {
    IsDecimal,
    IsNotEmpty,
    IsNumber,
    IsString,
    IsUUID,
    Max,
    Min
} from 'class-validator';

export class CreateAIGlobalSettingsDto {
    @IsNotEmpty()
    @IsUUID()
    agentId: string;

    @IsNotEmpty()
    @IsString()
    businessName: string;

    @IsNotEmpty()
    @IsString()
    aiModel: string;

    @IsNotEmpty()
    @IsString()
    aiLanguage: string;

    @IsNotEmpty()
    @IsNumber()
    @Min(0)
    @Max(2)
    temperature: number;
}

export class UpdateAIGlobalSettingsDto {
    @IsString()
    businessName?: string;

    @IsString()
    aiModel?: string;

    @IsString()
    aiLanguage?: string;

    @IsNumber()
    @Min(0)
    @Max(2)
    temperature?: number;
}

export class AIGlobalSettingsResponseDto {
    id: string;
    agentId: string;
    businessName: string;
    aiModel: string;
    aiLanguage: string;
    temperature: number;
    createdAt: Date;
    updatedAt: Date;
}
