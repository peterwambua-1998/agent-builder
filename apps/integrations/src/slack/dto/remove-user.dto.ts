import { IsString, IsNotEmpty } from 'class-validator';

export class RemoveUserDto {
    @IsString()
    @IsNotEmpty({ message: 'userId cannot be empty' })
    userId: string;
}
