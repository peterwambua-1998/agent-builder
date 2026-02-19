import {
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsBoolean,
    IsString
} from 'class-validator';

export class CreatePlanFeatureValueDto {
    @IsNotEmpty()
    @IsNumber()
    plan_id: number;

    @IsNotEmpty()
    @IsNumber()
    feature_id: number;

    @IsOptional()
    @IsNumber()
    numeric_value?: number;

    @IsOptional()
    @IsBoolean()
    boolean_value?: boolean;

    @IsOptional()
    @IsString()
    text_value?: string;
}
