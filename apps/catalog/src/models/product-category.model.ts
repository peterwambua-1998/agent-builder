import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey
} from 'sequelize-typescript';
import { Product } from './product.model';
import { Category } from './category.model';

@Table({ tableName: 'ProductCategories', timestamps: true })
export class ProductCategory extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => Product)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare productId: string;

    @ForeignKey(() => Category)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare categoryId: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false
    })
    declare isPrimary: boolean;
}
