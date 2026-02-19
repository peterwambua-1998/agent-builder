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
    tableName: 'sync_rules',
    timestamps: true
})
export class SyncRule extends Model {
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
    declare entityType: string;

    @Column(DataType.STRING)
    declare syncDirection: string;

    @Column(DataType.STRING)
    declare conflictResolution: string;

    @Column(DataType.INTEGER)
    declare syncFrequency: number;

    @Column(DataType.JSONB)
    declare platforms: any;

    @Column(DataType.JSONB)
    declare conditions: any;

    @Column(DataType.BOOLEAN)
    declare isActive: boolean;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
