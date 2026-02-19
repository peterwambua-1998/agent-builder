import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey
} from 'sequelize-typescript';
import { Group } from './group.model';
import { Member } from '../../members/models/member.model';

@Table({
    tableName: 'group_members',
    timestamps: false // Typically, join tables don't need timestamps
})
export class GroupMember extends Model {
    @ForeignKey(() => Group)
    @Column({
        type: DataType.UUID,
        allowNull: false,
        primaryKey: true // Composite primary key
    })
    declare groupId: string;

    @ForeignKey(() => Member)
    @Column({
        type: DataType.UUID,
        allowNull: false,
        primaryKey: true // Composite primary key
    })
    declare memberId: string;
}
