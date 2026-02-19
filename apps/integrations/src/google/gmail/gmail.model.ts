import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default
} from 'sequelize-typescript';

@Table({ tableName: 'gmail_users' })
export class GmailUser extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false,
        unique: true
    })
    declare gmail: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare historyId: string;

    //expiration
    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare expiration: string;
}
