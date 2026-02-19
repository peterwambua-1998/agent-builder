import {
    Table,
    Column,
    Model,
    DataType,
    BelongsToMany,
    HasMany
} from 'sequelize-typescript';
import { Member } from '../../members/models/member.model';
import { MemberRole } from '../../members/models/member-role.model';
import { RoleNavigationMenuPermission } from './role-navigation-menu-permission.model';

export enum RoleStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive'
}

@Table({
    tableName: 'roles',
    timestamps: true
})
export class Role extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true // Based on your schema, this can be null
    })
    declare userId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING,
        unique: false,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.ENUM(...Object.values(RoleStatus)),
        defaultValue: RoleStatus.ACTIVE,
        allowNull: false
    })
    declare status: RoleStatus;

    @BelongsToMany(() => Member, () => MemberRole)
    declare members: Member[];

    // Explicitly define foreignKey and sourceKey for the HasMany association
    @HasMany(() => RoleNavigationMenuPermission, {
        foreignKey: 'roleId',
        sourceKey: 'id'
    })
    declare roleNavigationMenuPermissions: RoleNavigationMenuPermission[];
}
