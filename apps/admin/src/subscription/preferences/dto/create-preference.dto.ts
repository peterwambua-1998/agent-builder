import {
    IsNotEmpty,
    IsNumber,
    IsString,
    IsOptional,
    IsIn,
    IsDecimal
} from 'class-validator';

export class CreatePreferenceDto {
    @IsNotEmpty()
    @IsNumber()
    subscriber_id: number;

    @IsNotEmpty()
    @IsString()
    preference_key: string;

    @IsOptional()
    @IsString()
    preference_value?: string;

    @IsOptional()
    @IsString()
    @IsIn(['explicit', 'implicit'])
    source?: string;

    @IsOptional()
    @IsDecimal()
    confidence?: number;
}
