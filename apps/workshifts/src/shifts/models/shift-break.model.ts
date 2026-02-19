import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt,
    AllowNull,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Shift } from './shift.model';

@Table({
    tableName: 'shift_breaks',
    timestamps: true
})
export class ShiftBreak extends Model<ShiftBreak> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => Shift)
    @AllowNull(false)
    @Column(DataType.UUID)
    shiftId: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    name: string;

    @AllowNull(false)
    @Column({
        type: DataType.TIME,
        allowNull: false
    })
    startTime: string;

    @AllowNull(false)
    @Column({
        type: DataType.TIME,
        allowNull: false
    })
    endTime: string;

    @CreatedAt
    @Column(DataType.DATE)
    declare createdAt: Date;

    @UpdatedAt
    @Column(DataType.DATE)
    declare updatedAt: Date;

    @BelongsTo(() => Shift)
    shift: Shift;
}
