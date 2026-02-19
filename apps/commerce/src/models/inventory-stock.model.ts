import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    ForeignKey,
    BelongsTo,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { Product } from './product.model';
import { InventoryLocation } from './inventory-location.model';

@Table({
    tableName: 'inventory_stocks',
    timestamps: true
})
export class InventoryStock extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @ForeignKey(() => Product)
    @AllowNull(false)
    @Column(DataType.UUID)
    declare productId: string;

    @ForeignKey(() => InventoryLocation)
    @AllowNull(false)
    @Column(DataType.UUID)
    declare locationId: string;

    @Column(DataType.INTEGER)
    declare quantity: number;

    @Column(DataType.INTEGER)
    declare reserved: number;

    @Column(DataType.INTEGER)
    declare available: number;

    @Column(DataType.INTEGER)
    declare lowStockThreshold: number;

    @BelongsTo(() => Product)
    declare product: Product;

    @BelongsTo(() => InventoryLocation)
    declare location: InventoryLocation;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
