import { IsEnum, IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateVariableDto {
    @IsNotEmpty()
    @IsUUID()
    agentId: string;

    @IsNotEmpty()
    @IsString()
    name: string;

    @IsEnum(['system', 'user'])
    type: 'system' | 'user';
}

export class UpdateVariableDto {
    @IsString()
    name?: string;

    @IsEnum(['system', 'user'])
    type?: 'system' | 'user';
}

export class VariableResponseDto {
    id: string;
    agentId: string;
    name: string;
    type: 'system' | 'user';
    createdAt: Date;
    updatedAt: Date;
}
