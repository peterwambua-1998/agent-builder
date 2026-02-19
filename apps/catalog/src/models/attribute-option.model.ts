import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany
} from 'sequelize-typescript';
import { Attribute } from './attribute.model';
import { VariantAttributeValue } from './variant-attribute-value.model';

@Table
export class AttributeOption extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => Attribute)
    @Column(DataType.UUID)
    declare attributeId: string;

    @Column
    declare value: string;

    @Column
    declare displayName: string;

    @Column
    declare colorHex: string;

    @Column
    declare imageUrl: string;

    @Column
    declare displayOrder: number;

    @BelongsTo(() => Attribute)
    declare attribute: Attribute;

    @HasMany(() => VariantAttributeValue)
    declare variantAttributeValues: VariantAttributeValue[];
}
