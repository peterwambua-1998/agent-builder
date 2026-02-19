// dto/file-path.dto.ts
import { IsString, IsUrl } from 'class-validator';
import { IsArray, ArrayNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';

export class FilePathDto {
    @IsString()
    filePath: string;
}

export class TextDto {
    @IsString()
    title: string;
    @IsString()
    text: string;
}

export class webDto {
    @IsArray()
    @ArrayNotEmpty()
    @IsUrl({}, { each: true })
    @Type(() => String)
    urls: string[];

    @IsString()
    title: string;
}
