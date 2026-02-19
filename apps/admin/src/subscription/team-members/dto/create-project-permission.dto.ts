import { IsNotEmpty, IsNumber, IsString, IsIn } from 'class-validator';
import { AllowNull, Column, DataType } from 'sequelize-typescript';

export class CreateProjectPermissionDto {
    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @IsNotEmpty()
    @IsNumber()
    project_id: number;

    @IsNotEmpty()
    @IsNumber()
    team_member_id: number;

    @IsNotEmpty()
    @IsString()
    @IsIn(['admin', 'edit', 'view'])
    permission_level: string;
}
