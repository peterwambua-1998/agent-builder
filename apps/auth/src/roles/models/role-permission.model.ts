import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    Index
} from 'sequelize-typescript';
import { Role } from './role.model';
import { Permission } from '../../permissions/models/permission.model';

@Table({
    tableName: 'role_permissions',
    timestamps: true,
    createdAt: 'created_at', // 👈 Map createdAt to `created_at`
    updatedAt: 'updated_at' // 👈 Map updatedAt to `updated_at`
})
export class RolePermission extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Role)
    @Index('role_permission_unique_index') // Add index for uniqueness
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare roleId: string;

    @ForeignKey(() => Permission)
    @Index('role_permission_unique_index') // Same index name for composite unique
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare permissionId: string;

    @Column({
        type: DataType.JSON,
        defaultValue: ['view'],
        allowNull: false
    })
    declare actions: string[];

    // Sequelize will handle these automatically now
    // based on createdAt / updatedAt mapping
    @Column({
        type: DataType.DATE,
        field: 'created_at'
    })
    declare createdAt: Date;

    @Column({
        type: DataType.DATE,
        field: 'updated_at'
    })
    declare updatedAt: Date;

    @BelongsTo(() => Role)
    declare role: Role;

    @BelongsTo(() => Permission)
    declare permission: Permission;
}
