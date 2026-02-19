import {
    Column,
    Model,
    Table,
    DataType,
    CreatedAt,
    UpdatedAt,
    BelongsTo,
    ForeignKey,
    HasMany
} from 'sequelize-typescript';
import { User } from '../../models/user.model';
import { Member } from '../../members/models/member.model';

export enum DesignationStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive',
    ARCHIVED = 'archived'
}

@Table({
    tableName: 'designations',
    timestamps: true
})
export class Designation extends Model<Designation> {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description?: string;

    @Column({
        type: DataType.ENUM(...Object.values(DesignationStatus)),
        allowNull: false,
        defaultValue: DesignationStatus.ACTIVE
    })
    declare status: DesignationStatus;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
