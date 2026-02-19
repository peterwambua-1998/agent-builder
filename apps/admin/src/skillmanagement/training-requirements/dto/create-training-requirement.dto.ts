import { ApiProperty } from '@nestjs/swagger';
import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsIn,
    IsUUID
} from 'class-validator';

export class CreateTrainingRequirementDto {
    @IsUUID()
    projectId: string;

    @ApiProperty({
        description: 'Requirement name',
        example: 'Safety Certification'
    })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ description: 'Requirement type', example: 'certification' })
    @IsString()
    @IsNotEmpty()
    type: string;

    @ApiProperty({
        description: 'Requirement status',
        enum: ['optional', 'required'],
        default: 'optional'
    })
    @IsIn(['optional', 'required'])
    status: 'optional' | 'required';

    @ApiProperty({
        description: 'Requirement description',
        example: 'Must have valid safety certification',
        required: false
    })
    @IsString()
    @IsOptional()
    description?: string;
}
