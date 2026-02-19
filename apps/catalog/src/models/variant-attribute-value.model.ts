import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { ProductVariant } from './product-variant.model';
import { Attribute } from './attribute.model';
import { AttributeOption } from './attribute-option.model';

@Table
export class VariantAttributeValue extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => ProductVariant)
    @Column(DataType.UUID)
    declare variantId: string;

    @ForeignKey(() => Attribute)
    @Column(DataType.UUID)
    declare attributeId: string;

    @ForeignKey(() => AttributeOption)
    @Column({ type: DataType.UUID, allowNull: true })
    declare attributeOptionId: string;

    @Column(DataType.TEXT)
    declare textValue: string;

    @Column(DataType.DECIMAL)
    declare numberValue: number;

    @Column
    declare booleanValue: boolean;

    @Column(DataType.DATE)
    declare dateValue: Date;

    @BelongsTo(() => ProductVariant)
    declare ProductVariants: ProductVariant;

    @BelongsTo(() => Attribute)
    declare attribute: Attribute;

    @BelongsTo(() => AttributeOption)
    declare attributeOption: AttributeOption;
}
