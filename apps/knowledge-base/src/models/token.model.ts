import { Table, Column, Model, DataType, Index } from 'sequelize-typescript';

@Table({
    tableName: 'tokens',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['userId', 'projectId', 'type']
        }
    ]
})
export class Token extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    accessToken: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    refreshToken: string;

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    expiryDate: Date;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    expiry_date: number;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    scope: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    type: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    @Index
    userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    @Index
    projectId: string;
}
