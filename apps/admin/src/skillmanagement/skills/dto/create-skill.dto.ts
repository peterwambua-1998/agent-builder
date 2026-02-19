import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';

export class CreateSkillDto {
    @IsUUID()
    projectId: string;

    @ApiProperty({ description: 'Skill name', example: 'JavaScript' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({
        description: 'Skill description',
        example: 'Proficiency in JavaScript programming language',
        required: false
    })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ description: 'Category ID', example: 'uuid-string' })
    @IsUUID()
    @IsNotEmpty()
    categoryId: string;

    @ApiProperty({ description: 'Skill type ID', example: 'uuid-string' })
    @IsUUID()
    @IsNotEmpty()
    typeId: string;
}
