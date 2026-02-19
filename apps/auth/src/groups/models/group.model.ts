import {
    Table,
    Column,
    Model,
    DataType,
    BelongsToMany
} from 'sequelize-typescript';
import { GroupMember } from './group-member.model';
import { Member } from '../../members/models/member.model';

@Table({
    tableName: 'groups',
    timestamps: true
})
export class Group extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
        // unique: true,
    })
    declare name: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
        // unique: true,
    })
    declare userId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare projectId: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare focusArea: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare isActive: boolean;

    @Column({
        type: DataType.ARRAY(DataType.UUID),
        allowNull: false,
        defaultValue: []
    })
    declare teamRoleIds: string[];

    @Column({
        type: DataType.ARRAY(DataType.UUID),
        allowNull: true,
        defaultValue: []
    })
    declare memberIds: string[];

    @BelongsToMany(() => Member, () => GroupMember)
    declare members: Member[];
}
