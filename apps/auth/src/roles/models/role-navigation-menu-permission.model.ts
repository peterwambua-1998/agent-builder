import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt,
    BelongsTo
} from 'sequelize-typescript';
import { Role } from './role.model';
import { NavigationMenu } from '../../navigation-menu/navigation-menu.model';

@Table({
    tableName: 'role_navigation_menu_permissions',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['roleId', 'navigationMenuItemId', 'userId', 'action'],
            name: 'role_nav_menu_action_unique_idx'
        }
    ]
})
export class RoleNavigationMenuPermission extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => Role)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare roleId: string;

    @ForeignKey(() => NavigationMenu)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare navigationMenuItemId: string;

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
    declare action: string;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;

    // Associations
    @BelongsTo(() => Role)
    declare role: Role;
}
