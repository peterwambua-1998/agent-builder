import {
    IsString,
    IsOptional,
    IsBoolean,
    IsArray,
    IsUUID,
    IsNotEmpty,
    ArrayNotEmpty
} from 'class-validator';

export class CreateGroupDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @IsArray()
    @IsUUID('4', { each: true })
    @ArrayNotEmpty()
    teamRoleIds: string[];

    @IsArray()
    @IsUUID(undefined, { each: true })
    @IsOptional()
    memberIds?: string[];
}

export class UpdateGroupDto {
    @IsString()
    @IsOptional()
    name?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @IsArray()
    @IsUUID('4', { each: true })
    @IsOptional()
    teamRoleIds?: string[];

    @IsArray()
    @IsUUID(undefined, { each: true })
    @IsOptional()
    memberIds?: string[];
}
