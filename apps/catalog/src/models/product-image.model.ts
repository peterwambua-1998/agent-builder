import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Product } from './product.model';
import { ProductVariant } from './product-variant.model';

@Table
export class ProductImage extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => Product)
    @Column(DataType.UUID)
    declare productId: string;

    @ForeignKey(() => ProductVariant)
    @Column(DataType.UUID)
    declare variantId: string;

    @Column
    declare imageUrl: string;

    @Column
    declare altText: string;

    @Column
    declare sortOrder: number;

    @Column
    declare isPrimary: boolean;

    @BelongsTo(() => Product)
    declare product: Product;

    @BelongsTo(() => ProductVariant)
    declare variant: ProductVariant;
}
