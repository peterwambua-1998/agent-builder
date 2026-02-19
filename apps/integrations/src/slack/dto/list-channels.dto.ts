import { IsString } from 'class-validator';

export class ListChannelsDto {
    @IsString()
    userId: string;
}
