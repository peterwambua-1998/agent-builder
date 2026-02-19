import { Table, Column, Model, DataType, Index } from 'sequelize-typescript';

@Table({
    tableName: 'page_tokens',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['userId', 'projectId']
        }
    ]
})
export class PageToken extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    @Index
    projectId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    token: string;
}
