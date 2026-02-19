import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';

export enum DepartmentStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive',
    DRAFT = 'draft'
}

@Table({
    tableName: 'departments',
    timestamps: true
})
export class Department extends Model<Department> {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare title: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare projectId: string;

    @ForeignKey(() => Department)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare parentId: string;

    @BelongsTo(() => Department, 'parentId')
    declare parent: Department;

    @Column({
        type: DataType.ENUM(...Object.values(DepartmentStatus)),
        defaultValue: DepartmentStatus.ACTIVE,
        allowNull: false
    })
    declare status: DepartmentStatus;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare userId: string;
}
