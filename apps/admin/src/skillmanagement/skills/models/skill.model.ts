import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt,
    AllowNull,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { SkillCategory } from '../../skill-categories/models/skill-category.model';
import { SkillType } from '../../skill-types/models/skill-type.model';

@Table({
    tableName: 'skills',
    timestamps: true
})
export class Skill extends Model<Skill> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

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
    declare projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @AllowNull(true)
    @Column(DataType.TEXT)
    declare description: string;

    @ForeignKey(() => SkillCategory)
    @AllowNull(false)
    @Column(DataType.UUID)
    declare categoryId: string;

    @ForeignKey(() => SkillType)
    @AllowNull(false)
    @Column(DataType.UUID)
    declare typeId: string;

    @CreatedAt
    @Column(DataType.DATE)
    declare createdAt: Date;

    @UpdatedAt
    @Column(DataType.DATE)
    declare updatedAt: Date;

    @BelongsTo(() => SkillCategory)
    category: SkillCategory;

    @BelongsTo(() => SkillType)
    type: SkillType;
}
