import {
    Table,
    Column,
    Model,
    DataType,
    AllowNull,
    PrimaryKey,
    Default
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';

@Table({
    tableName: 'quick_solutions',
    timestamps: true
})
export class QuickSolution extends Model<QuickSolution> {
    @PrimaryKey
    @Column({
        type: DataType.UUID,
        defaultValue: () => uuidv4()
    })
    declare id: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    title: string;

    @AllowNull(false)
    @Column(DataType.TEXT)
    content: string;

    @AllowNull(false)
    @Default(true)
    @Column(DataType.BOOLEAN)
    status: boolean;

    @AllowNull(false)
    @Column(DataType.STRING)
    categoryId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    projectId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    userId: string;

    @Column(DataType.DATE)
    declare createdAt: Date;

    @Column(DataType.DATE)
    declare updatedAt: Date;
}
