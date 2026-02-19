import {
    Column,
    DataType,
    Model,
    Table,
    BelongsTo
} from 'sequelize-typescript';
import { InventoryLocation } from '../../locations/models/inventory-location.model';

@Table({
    tableName: 'inventory_stocks'
})
export class InventoryStock extends Model {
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
        type: DataType.UUID,
        allowNull: false,
        field: 'variant_id'
    })
    declare variantId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false,
        field: 'location_id'
    })
    declare locationId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    declare quantity: number;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    declare reservedQuantity: number;

    @Column({
        type: DataType.VIRTUAL,
        get(this: InventoryStock) {
            return (
                Number(this.getDataValue('quantity')) -
                Number(this.getDataValue('reservedQuantity'))
            );
        }
    })
    declare total_quantity: number;

    @Column({
        type: DataType.VIRTUAL,
        get(this: InventoryStock) {
            return Number(this.getDataValue('reservedQuantity'));
        }
    })
    declare total_reserved: number;

    @BelongsTo(() => InventoryLocation, { foreignKey: 'locationId' })
    declare location: InventoryLocation;

    declare project?: any;
    declare variant?: any;
}
