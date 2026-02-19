import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default
} from 'sequelize-typescript';

@Table({
    tableName: 'telegram_sessions',
    indexes: [
        {
            unique: true,
            fields: ['phoneNumber', 'userId']
        }
    ]
})
export class TelegramModels extends Model<TelegramModels> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare phoneNumber: string;

    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare session: any;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare userId: string;
}
