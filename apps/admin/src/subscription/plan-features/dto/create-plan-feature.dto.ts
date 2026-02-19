import {
    IsNotEmpty,
    IsString,
    IsOptional,
    MaxLength,
    IsIn
} from 'class-validator';

export class CreatePlanFeatureDto {
    @IsNotEmpty()
    @IsString()
    @MaxLength(100)
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsNotEmpty()
    @IsString()
    @IsIn(['numeric_limit', 'boolean_feature', 'text_value'])
    feature_type: string;
}
