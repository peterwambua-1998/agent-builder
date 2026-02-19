import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey
} from 'sequelize-typescript';
import { Member } from './member.model';
import { Role } from '../../roles/models/role.model';

@Table({
    tableName: 'member_roles',
    timestamps: false // Junction tables typically don't need timestamps
})
export class MemberRole extends Model {
    @ForeignKey(() => Member)
    @Column({
        type: DataType.UUID,
        primaryKey: true
    })
    declare memberId: string;

    @ForeignKey(() => Role)
    @Column({
        type: DataType.UUID,
        primaryKey: true
    })
    declare roleId: string;
}
