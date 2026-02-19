import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { InventoryStock } from '../../inventory/models/inventory-stock.model';

@Table({
    tableName: 'inventory_locations',
    timestamps: true,
    underscored: true
})
export class InventoryLocation extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false,
        field: 'project_id'
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare address: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false,
        field: 'is_default'
    })
    declare is_default: boolean;

    @HasMany(() => InventoryStock, { foreignKey: 'locationId' })
    declare stocks: InventoryStock[];

    declare project?: any;
}
