import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';

@Table({
    tableName: 'field_mappings',
    timestamps: true
})
export class FieldMapping extends Model {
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
    declare sourcePlatform: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare targetPlatform: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare entityType: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare sourceField: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare targetField: string;

    @Column(DataType.STRING)
    declare transformationType: string;

    @Column(DataType.JSONB)
    declare transformationConfig: any;

    @Column(DataType.BOOLEAN)
    declare isActive: boolean;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
