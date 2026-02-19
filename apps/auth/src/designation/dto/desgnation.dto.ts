import {
    IsOptional,
    IsString,
    IsEnum,
    IsUUID,
    IsNotEmpty
} from 'class-validator';

export enum DesignationStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive',
    ARCHIVED = 'archived'
}

export class CreateDesignationDto {
    @IsUUID()
    @IsNotEmpty()
    userId: string;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsEnum(DesignationStatus)
    @IsOptional()
    status?: DesignationStatus;
}
export class CreateDesignationRequestDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsEnum(DesignationStatus)
    @IsOptional()
    status?: DesignationStatus;
}

export class UpdateDesignationDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsEnum(DesignationStatus)
    status?: DesignationStatus;
}

export class AssignDesignationDto {
    @IsNotEmpty()
    @IsUUID()
    designationId: string;
}
