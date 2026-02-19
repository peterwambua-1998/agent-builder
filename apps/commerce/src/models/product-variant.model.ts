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

@Table({
    tableName: 'product_variants',
    timestamps: true
})
export class ProductVariant extends Model {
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

    @Column(DataType.STRING)
    declare sku: string;

    @Column(DataType.STRING)
    declare name: string;

    @Column(DataType.DECIMAL(10, 2))
    declare price: number;

    @Column(DataType.DECIMAL(10, 2))
    declare compareAtPrice: number;

    @Column(DataType.DECIMAL(10, 2))
    declare cost: number;

    @Column(DataType.INTEGER)
    declare stockQuantity: number;

    @Column(DataType.INTEGER)
    declare stock: number;

    @Column(DataType.STRING)
    declare size: string;

    @Column(DataType.STRING)
    declare color: string;

    @Column(DataType.STRING)
    declare material: string;

    @Column(DataType.STRING)
    declare image: string;

    @Column(DataType.STRING)
    declare weight: string;

    @Column(DataType.JSONB)
    declare attributes: any;

    @Column(DataType.JSONB)
    declare platformIds: any;

    @BelongsTo(() => Product)
    declare product: Product;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
