import {
    IsString,
    IsOptional,
    IsUUID,
    IsEnum,
    IsNotEmpty,
    IsNumber,
    Min,
    IsArray
} from 'class-validator';
import { NavigationMenuStatus } from '../enums/navigation-menu-status.enum';
import { Type } from 'class-transformer';

export class CreateNavigationMenuDto {
    @IsNotEmpty()
    @IsString()
    title: string;

    @IsNotEmpty()
    @IsString()
    url: string;

    @IsOptional()
    @IsString()
    icon?: string;

    @IsOptional()
    @IsEnum(NavigationMenuStatus)
    status?: NavigationMenuStatus;

    @IsOptional()
    @IsNumber()
    @Min(0)
    level?: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    order?: number;

    @IsOptional()
    @IsArray()
    @IsNumber({}, { each: true }) // Validate each element as a number
    @Type(() => Number) // Transform each element to number
    planIds?: number[];

    @IsOptional()
    @IsUUID()
    parentId?: string | null;
}
