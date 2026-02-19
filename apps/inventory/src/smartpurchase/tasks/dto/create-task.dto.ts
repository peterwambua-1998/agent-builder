import {
    IsEnum,
    IsOptional,
    IsDateString,
    IsObject,
    IsUUID
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskType } from '../entities/po-system-task.entity';

export class CreateTaskDto {
    @ApiProperty({ description: 'Task type', enum: TaskType })
    @IsEnum(TaskType)
    task_type: TaskType;

    @ApiProperty({ description: 'Project ID', type: String })
    @IsUUID()
    projectId: string;

    @ApiPropertyOptional({ description: 'Task parameters' })
    @IsOptional()
    @IsObject()
    parameters?: any;

    @ApiPropertyOptional({ description: 'Scheduled execution time' })
    @IsOptional()
    @IsDateString()
    scheduled_at?: string;
}
