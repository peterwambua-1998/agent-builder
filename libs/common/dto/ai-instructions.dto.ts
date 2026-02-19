import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateAiInstructionsDto {
    @IsNotEmpty()
    @IsUUID()
    agentId: string;

    @IsNotEmpty()
    @IsString()
    instruction: string;
}

export class UpdateAiInstructionsDto {
    @IsString()
    instruction?: string;
}

export class AiInstructionsResponseDto {
    id: string;
    agentId: string;
    instruction: string;
    createdAt: Date;
    updatedAt: Date;
}
