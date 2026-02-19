import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { Subscriber } from '../../subscribers/models/subscriber.model';
import { SubscriberTeamMember } from '../../team-members/models/subscriber-team-member.model';

@Table({
    tableName: 'subscriber_audit_logs',
    timestamps: false // We use performed_at instead
})
export class SubscriberAuditLog extends Model {
    @Column({
        type: DataType.INTEGER,
        primaryKey: true,
        autoIncrement: true
    })
    declare id: number;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @ForeignKey(() => Subscriber)
    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    subscriber_id: number;

    @ForeignKey(() => SubscriberTeamMember)
    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    team_member_id: number;

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    action_type: string; // create, update, delete, etc.

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    resource_type: string; // project, agent, team, etc.

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    resource_id: number;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    previous_state: object;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    new_state: object;

    @Column({
        type: DataType.STRING(45),
        allowNull: true
    })
    ip_address: string;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    performed_at: Date;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;

    @BelongsTo(() => SubscriberTeamMember)
    team_member: SubscriberTeamMember;
}
