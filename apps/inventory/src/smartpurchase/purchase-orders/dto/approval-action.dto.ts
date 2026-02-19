import { IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApprovalActionDto {
    @ApiProperty({ description: 'Approver user ID (UUID)', type: String })
    @IsUUID()
    approverId: string;

    @ApiPropertyOptional({ description: 'Approval comments' })
    @IsOptional()
    @IsString()
    comments?: string;
}
