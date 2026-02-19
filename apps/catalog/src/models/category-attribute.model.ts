import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Category } from './category.model';
import { Attribute } from './attribute.model';

@Table
export class CategoryAttribute extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => Category)
    @Column(DataType.UUID)
    declare categoryId: string;

    @ForeignKey(() => Attribute)
    @Column(DataType.UUID)
    declare attributeId: string;

    @Column
    declare isRequired: boolean;

    @BelongsTo(() => Category)
    declare category: Category;

    @BelongsTo(() => Attribute)
    declare attribute: Attribute;
}
