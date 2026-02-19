import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    HasMany,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { InventoryStock } from './inventory-stock.model';

@Table({
    tableName: 'inventory_locations',
    timestamps: true
})
export class InventoryLocation extends Model {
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

    @AllowNull(false)
    @Column(DataType.STRING)
    declare name: string;

    @Column(DataType.STRING)
    declare code: string;

    @Column(DataType.STRING)
    declare type: string;

    @Column(DataType.JSONB)
    declare address: any;

    @Column(DataType.BOOLEAN)
    declare isActive: boolean;

    @HasMany(() => InventoryStock)
    declare stocks: InventoryStock[];

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
