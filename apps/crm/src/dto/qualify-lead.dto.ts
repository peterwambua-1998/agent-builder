import { IsString, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
    BudgetStatus,
    AuthorityLevel,
    NeedLevel,
    TimelineRange
} from '../models/lead.model';

export class QualifyLeadDto {
    // BANT Qualification fields
    @ApiProperty({ enum: BudgetStatus, description: 'Budget status' })
    @IsEnum(BudgetStatus)
    budget: BudgetStatus;

    @ApiProperty({ enum: AuthorityLevel, description: 'Authority level' })
    @IsEnum(AuthorityLevel)
    authority: AuthorityLevel;

    @ApiProperty({ enum: NeedLevel, description: 'Need level' })
    @IsEnum(NeedLevel)
    need: NeedLevel;

    @ApiProperty({ enum: TimelineRange, description: 'Timeline range' })
    @IsEnum(TimelineRange)
    timeline: TimelineRange;
}
