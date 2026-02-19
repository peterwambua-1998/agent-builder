import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { NavigationMenuStatus } from './enums/navigation-menu-status.enum';

@Table({
    tableName: 'navigation_menus',
    timestamps: true,
    underscored: true
})
export class NavigationMenu extends Model<NavigationMenu> {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare title: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare url: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare icon: string;

    @Column({
        type: DataType.ENUM(...Object.values(NavigationMenuStatus)),
        defaultValue: NavigationMenuStatus.ACTIVE,
        allowNull: false
    })
    declare status: NavigationMenuStatus;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0,
        allowNull: false
    })
    declare level: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0,
        allowNull: false
    })
    declare order: number;

    @Column({
        field: 'planIds',
        type: DataType.JSON, // Use JSON type to store array
        allowNull: true
    })
    declare planIds: number[];

    @Column({
        field: 'userId',
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @ForeignKey(() => NavigationMenu)
    @Column({
        field: 'parentId',
        type: DataType.UUID,
        allowNull: true
    })
    declare parentId: string;

    @BelongsTo(() => NavigationMenu, 'parentId')
    declare parent: NavigationMenu;
}
