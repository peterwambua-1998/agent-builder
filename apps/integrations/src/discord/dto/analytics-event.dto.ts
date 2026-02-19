// analytics-range.dto.ts
import { IsString, IsDateString } from 'class-validator';

export class AnalyticsRangeDto {
    @IsString()
    guildId: string;

    @IsDateString()
    from: string; // YYYY-MM-DD format

    @IsDateString()
    to: string; // YYYY-MM-DD format
}
