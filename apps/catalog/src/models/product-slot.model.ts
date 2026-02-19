import {
    Column,
    Model,
    Table,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Product } from './product.model';

@Table
export class ProductSlot extends Model<ProductSlot> {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => Product)
    @Column({ type: DataType.UUID, allowNull: false })
    declare productId: string;

    @BelongsTo(() => Product)
    declare product: Product;

    @Column({ type: DataType.DATE, allowNull: false })
    declare startTime: Date;

    @Column({ type: DataType.DATE, allowNull: false })
    declare endTime: Date;

    @Column({ type: DataType.BOOLEAN, defaultValue: false })
    declare isBooked: boolean;

    @Column({ type: DataType.STRING, allowNull: true })
    declare bookedBy: string | null;

    @Column({ type: DataType.DATEONLY, allowNull: true })
    declare date: string | null;

    @Column({
        type: DataType.ENUM('available', 'booked', 'maintenance', 'reserved'),
        defaultValue: 'available'
    })
    declare status: 'available' | 'booked' | 'maintenance' | 'reserved';
}
