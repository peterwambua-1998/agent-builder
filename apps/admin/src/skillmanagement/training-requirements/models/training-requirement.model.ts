import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt,
    AllowNull
} from 'sequelize-typescript';

@Table({
    tableName: 'training_requirements',
    timestamps: true
})
export class TrainingRequirement extends Model<TrainingRequirement> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    name: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(100),
        allowNull: false
    })
    type: string;

    @AllowNull(false)
    @Default('optional')
    @Column({
        type: DataType.ENUM('optional', 'required'),
        allowNull: false,
        defaultValue: 'optional'
    })
    status: 'optional' | 'required';

    @AllowNull(true)
    @Column(DataType.TEXT)
    description: string;

    @CreatedAt
    @Column(DataType.DATE)
    declare createdAt: Date;

    @UpdatedAt
    @Column(DataType.DATE)
    declare updatedAt: Date;
}
