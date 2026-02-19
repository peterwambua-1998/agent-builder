import {
    Table,
    Column,
    Model,
    DataType,
    BelongsToMany,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { Role } from '../../roles/models/role.model';
import { RolePermission } from '../../roles/models/role-permission.model';

export enum PermissionStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive'
}

export enum PermissionCategory {
    USER_MANAGEMENT = 'User Management',
    TICKET_MANAGEMENT = 'Ticket Management',
    ROLE_MANAGEMENT = 'Role Management',
    SETTINGS = 'Settings',
    REPORTS = 'Reports',
    API_ACCESS = 'API Access'
}

export enum PermissionResource {
    USERS = 'Users',
    TICKETS = 'Tickets',
    ROLES = 'Roles',
    GROUPS = 'Groups',
    DEPARTMENTS = 'Departments',
    SYSTEM = 'System'
}

@Table({
    tableName: 'permissions',
    timestamps: true,
    underscored: true // maps created_at and updated_at
})
export class Permission extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        unique: true,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.UUID,
        allowNull: false, // or false if you want to make it required
        field: 'userId' // This maps to the actual column name in the database
    })
    declare userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.ENUM('active', 'inactive'), // Must match DB type
        allowNull: false,
        defaultValue: 'active'
    })
    declare status: PermissionStatus;

    @Column({
        type: DataType.ENUM(
            'User Management',
            'Ticket Management',
            'Role Management',
            'Settings',
            'Reports',
            'API Access'
        ),
        allowNull: false
    })
    declare category: PermissionCategory;

    @Column({
        type: DataType.ENUM(
            'Users',
            'Tickets',
            'Roles',
            'Groups',
            'Departments',
            'System'
        ),
        allowNull: false
    })
    declare resource: PermissionResource;

    @CreatedAt
    @Column({ field: 'created_at' })
    declare createdAt: Date;

    @UpdatedAt
    @Column({ field: 'updated_at' })
    declare updatedAt: Date;

    @BelongsToMany(() => Role, () => RolePermission)
    declare roles: Role[];
}
