import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany,
    AllowNull
} from 'sequelize-typescript';
import { Subscriber } from '../../subscribers/models/subscriber.model';
import { ProjectPermission } from './project-permission.model';

@Table({
    tableName: 'subscriber_team_members',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['subscriber_id', 'email']
        }
    ]
})
export class SubscriberTeamMember extends Model {
    @Column({
        type: DataType.INTEGER,
        primaryKey: true,
        autoIncrement: true
    })
    declare id: number;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @ForeignKey(() => Subscriber)
    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    subscriber_id: number;

    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    email: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    first_name: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    last_name: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    role: string; // admin, editor, viewer

    @Column({
        type: DataType.STRING(50),
        defaultValue: 'invited'
    })
    status: string; // invited, active, suspended

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    last_login_at: Date;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;

    @HasMany(() => ProjectPermission)
    project_permissions: ProjectPermission[];
}
