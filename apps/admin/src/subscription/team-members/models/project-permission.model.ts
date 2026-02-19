import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { SubscriberTeamMember } from './subscriber-team-member.model';

@Table({
    tableName: 'project_permissions',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['project_id', 'team_member_id']
        }
    ]
})
export class ProjectPermission extends Model {
    @Column({
        type: DataType.INTEGER,
        primaryKey: true,
        autoIncrement: true
    })
    declare id: number;

    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    project_id: number;
    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @ForeignKey(() => SubscriberTeamMember)
    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    team_member_id: number;

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    permission_level: string; // admin, edit, view

    @BelongsTo(() => SubscriberTeamMember)
    team_member: SubscriberTeamMember;
}
