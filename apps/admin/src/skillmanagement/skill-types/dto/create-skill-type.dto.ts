import { ApiProperty } from '@nestjs/swagger';
import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsIn,
    IsArray,
    IsUUID
} from 'class-validator';

export class CreateSkillTypeDto {
    @IsUUID()
    projectId: string;

    @ApiProperty({
        description: 'Skill type name',
        example: 'Programming Language'
    })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({
        description: 'Skill type description',
        example: 'Programming languages and frameworks',
        required: false
    })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({
        description: 'Training level',
        enum: ['basic', 'intermediate', 'advanced'],
        default: 'basic'
    })
    @IsIn(['basic', 'intermediate', 'advanced'])
    trainingLevel: 'basic' | 'intermediate' | 'advanced';

    @ApiProperty({
        description: 'Tags associated with this skill type',
        example: ['coding', 'development', 'software'],
        required: false,
        isArray: true
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];
}
