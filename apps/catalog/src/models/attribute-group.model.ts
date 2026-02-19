import { Column, Model, Table, DataType, HasMany } from 'sequelize-typescript';
import { Attribute } from './attribute.model';

@Table
export class AttributeGroup extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column(DataType.UUID)
    declare projectId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare userId: string;

    @Column
    declare attributeGroupName: string;

    @Column(DataType.TEXT)
    declare description: string;

    @Column
    declare isRequired: boolean;

    @Column
    declare displayOrder: number;

    @HasMany(() => Attribute)
    declare attributes: Attribute[];
}
