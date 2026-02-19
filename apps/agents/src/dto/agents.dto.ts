import { IsBoolean, IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateAgentDto {
    @IsNotEmpty()
    @IsUUID()
    projectId: string;

    @IsNotEmpty()
    @IsUUID()
    userId: string;

    @IsNotEmpty()
    @IsString()
    name: string;

    @IsBoolean()
    live?: boolean;
}

export class UpdateAgentDto {
    @IsUUID()
    projectId?: string;

    @IsUUID()
    userId?: string;

    @IsString()
    name?: string;

    @IsBoolean()
    live?: boolean;
}

export class AgentResponseDto {
    id: string;
    projectId: string;
    userId: string;
    name: string;
    createdAt: Date;
    updatedAt: Date;
}
