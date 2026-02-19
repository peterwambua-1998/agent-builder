import {
    Column,
    Model,
    Table,
    DataType,
    BelongsToMany,
    HasMany,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Product } from './product.model';
import { ProductCategory } from './product-category.model';
import { CategoryAttribute } from './category-attribute.model';

@Table
export class Category extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column
    declare categoryName: string;

    @Column
    declare slug: string;

    @Column(DataType.TEXT)
    declare description: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false
    })
    declare isActive: boolean;

    @Column({ type: DataType.UUID, allowNull: false })
    declare projectId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare userId: string;

    @ForeignKey(() => Category)
    @Column({ type: DataType.UUID, allowNull: true })
    declare parentId: string;

    @BelongsTo(() => Category, 'parentId')
    declare parent?: Category;

    @HasMany(() => Category, 'parentId')
    declare children?: Category[];

    @BelongsToMany(() => Product, () => ProductCategory)
    declare products: Product[];

    @HasMany(() => CategoryAttribute)
    declare categoryAttributes: CategoryAttribute[];
}
