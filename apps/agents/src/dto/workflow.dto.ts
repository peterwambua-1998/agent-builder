import {
    IsNotEmpty,
    IsString,
    IsUUID,
    IsArray,
    IsOptional,
    IsBoolean
} from 'class-validator';

export class CreateWorkflowDto {
    @IsNotEmpty()
    @IsUUID()
    agentId: string;

    @IsNotEmpty()
    @IsUUID()
    projectId: string;

    @IsNotEmpty()
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsNotEmpty()
    @IsArray()
    nodes: any[];

    @IsNotEmpty()
    @IsArray()
    edges: any[];

    @IsNotEmpty()
    @IsArray()
    variables: any[];

    @IsOptional()
    @IsString()
    version?: string;
}

export class UpdateWorkflowDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsArray()
    nodes?: any[];

    @IsOptional()
    @IsArray()
    edges?: any[];

    @IsOptional()
    @IsArray()
    variables?: any[];

    @IsOptional()
    @IsString()
    version?: string;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}

export class WorkflowResponseDto {
    id: string;
    agentId: string;
    projectId: string;
    name: string;
    description?: string;
    nodes: any[];
    edges: any[];
    variables: any[];
    version: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
