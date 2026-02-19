import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class DriveFileDto {
    @IsString()
    id: string;

    @IsString()
    name: string;

    @IsString()
    mimeType: string;

    @IsOptional()
    @IsString()
    webViewLink?: string;

    @IsOptional()
    @IsString()
    iconLink?: string;

    @IsOptional()
    @IsString()
    thumbnailLink?: string;

    @IsOptional()
    @IsString()
    createdTime?: string;

    @IsOptional()
    @IsString()
    modifiedTime?: string;

    @IsOptional()
    size?: number;
}

export class SearchFilesDto {
    @IsOptional()
    @IsString()
    query?: string;

    @IsOptional()
    @IsString()
    mimeType?: string;

    @IsString()
    @IsNotEmpty()
    projectId: string;
}

export class DownloadFileDto {
    @IsString()
    @IsNotEmpty()
    fileId: string;

    @IsString()
    @IsNotEmpty()
    projectId: string;
}

export class DownloadFileResponseDto {
    success: boolean;
    file: {
        id: string;
        name: string;
        mimeType: string;
        path: string;
        size: number;
    };
}
