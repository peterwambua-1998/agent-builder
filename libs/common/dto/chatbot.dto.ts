import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateChatbotDto {
    @IsNotEmpty()
    @IsString()
    @MaxLength(100)
    name: string;

    @IsNotEmpty()
    @IsString()
    @MaxLength(500)
    description: string;
}

export class UpdateChatbotDto {
    @IsString()
    @MaxLength(100)
    name?: string;

    @IsString()
    @MaxLength(500)
    description?: string;
}
