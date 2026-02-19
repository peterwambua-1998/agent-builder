import {
    Model,
    Column,
    PrimaryKey,
    Default,
    DataType,
    Table
} from 'sequelize-typescript';

@Table({
    tableName: 'slack_users',
    indexes: [
        {
            unique: true,
            fields: ['UserId', 'teamId']
        }
    ]
})
export class SlackUser extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare UserId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare teamId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare teamName: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare accessToken: string;
}
