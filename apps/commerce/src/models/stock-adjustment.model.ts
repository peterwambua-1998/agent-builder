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
    tableName: 'stock_adjustments',
    timestamps: true
})
export class StockAdjustment extends Model {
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
    @Column(DataType.UUID)
    declare locationId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare type: string;

    @Column(DataType.INTEGER)
    declare quantityBefore: number;

    @Column(DataType.INTEGER)
    declare quantityChange: number;

    @Column(DataType.INTEGER)
    declare quantityAfter: number;

    @Column(DataType.STRING)
    declare reason: string;

    @Column(DataType.TEXT)
    declare notes: string;

    @BelongsTo(() => Product)
    declare product: Product;

    @BelongsTo(() => InventoryLocation)
    declare location: InventoryLocation;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
