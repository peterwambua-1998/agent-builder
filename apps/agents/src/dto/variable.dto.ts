import { IsEnum, IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateVariableDto {
    @IsNotEmpty()
    @IsUUID()
    agentId: string;

    @IsNotEmpty()
    @IsString()
    name: string;

    @IsEnum(['system', 'user'])
    type?: 'system' | 'user';

    @IsString()
    description?: string;
}

export class UpdateVariableDto {
    @IsString()
    name?: string;

    @IsEnum(['system', 'user'])
    type?: 'system' | 'user';

    @IsString()
    description?: string;
}

export class VariableResponseDto {
    id: string;
    agentId: string;
    name: string;
    type: string;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
}
