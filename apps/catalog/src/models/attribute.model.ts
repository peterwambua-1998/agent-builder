import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany
} from 'sequelize-typescript';
import { AttributeGroup } from './attribute-group.model';
import { AttributeOption } from './attribute-option.model';
import { CategoryAttribute } from './category-attribute.model';
import { VariantAttributeValue } from './variant-attribute-value.model';

@Table
export class Attribute extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare userId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare projectId: string;

    @ForeignKey(() => AttributeGroup)
    @Column(DataType.UUID)
    declare groupId: string;

    @Column
    declare attributeName: string;

    @Column
    declare displayName: string;

    @Column
    declare type: string;

    @Column(DataType.TEXT)
    declare description: string;

    @Column
    declare isRequired: boolean;

    @Column
    declare isFilterable: boolean;

    @Column
    declare isComparable: boolean;

    @Column
    declare isVisibleOnFrontend: boolean;

    @Column
    declare displayOrder: number;

    @BelongsTo(() => AttributeGroup)
    declare group: AttributeGroup;

    @HasMany(() => AttributeOption)
    declare options: AttributeOption[];

    @HasMany(() => CategoryAttribute)
    declare categoryAttributes: CategoryAttribute[];

    @HasMany(() => VariantAttributeValue)
    declare variantAttributeValues: VariantAttributeValue[];
}
