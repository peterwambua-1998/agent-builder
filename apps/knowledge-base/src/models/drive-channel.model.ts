import { Table, Column, Model, DataType, Index } from 'sequelize-typescript';

@Table({
    tableName: 'drive_channels',
    timestamps: true
})
export class DriveChannel extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    @Index
    projectId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    @Index
    userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    channelId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    resourceId: string;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        get() {
            const value = this.getDataValue('expiration');
            return value ? new Date(value) : null;
        },
        set(value: Date | string | null) {
            this.setDataValue(
                'expiration',
                value instanceof Date ? value : value ? new Date(value) : null
            );
        }
    })
    declare expiration: Date;
}
