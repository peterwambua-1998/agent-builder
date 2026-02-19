import { PartialType } from '@nestjs/mapped-types';
import { IsOptional, IsString, IsUUID, IsInt } from 'class-validator';

export class CreateApiTransformationDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsInt()
    sourceApiId: number;

    @IsInt()
    sourceEndpointId: number;

    @IsInt()
    targetApiId: number;

    @IsInt()
    targetEndpointId: number;

    @IsOptional()
    @IsString()
    transformationCode?: string;
}

export class UpdateApiTransformationDto extends PartialType(
    CreateApiTransformationDto
) {}
