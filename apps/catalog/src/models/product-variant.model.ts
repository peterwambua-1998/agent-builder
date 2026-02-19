import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany
} from 'sequelize-typescript';
import { Product } from './product.model';
import { ProductImage } from './product-image.model';
import { VariantAttributeValue } from './variant-attribute-value.model';

@Table
export class ProductVariant extends Model<ProductVariant> {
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

    @Column
    declare sku: string;

    @Column
    declare name: string;

    @Column(DataType.DECIMAL)
    declare priceAdjustment: number;

    @Column
    declare lowStockThreshold: number;

    @Column(DataType.DECIMAL)
    declare weightAdjustment: number;

    @Column
    declare isDefault: boolean;

    @Column
    declare imageUrl: string;

    @Column
    declare status: string;

    @BelongsTo(() => Product)
    declare product: Product;

    @HasMany(() => ProductImage)
    declare images: ProductImage[];

    @HasMany(() => VariantAttributeValue)
    declare VariantAttributeValues: VariantAttributeValue[];
}
