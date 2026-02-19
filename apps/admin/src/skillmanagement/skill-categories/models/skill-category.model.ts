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
    HasMany
} from 'sequelize-typescript';
import { Skill } from '../../skills/models/skill.model';

@Table({
    tableName: 'skill_categories',
    timestamps: true
})
export class SkillCategory extends Model<SkillCategory> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(255),
        allowNull: false,
        unique: true
    })
    name: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @AllowNull(true)
    @Column(DataType.TEXT)
    description: string;

    @AllowNull(false)
    @Default('active')
    @Column({
        type: DataType.ENUM('active', 'inactive'),
        allowNull: false,
        defaultValue: 'active'
    })
    status: 'active' | 'inactive';

    @CreatedAt
    @Column(DataType.DATE)
    declare createdAt: Date;

    @UpdatedAt
    @Column(DataType.DATE)
    declare updatedAt: Date;

    @HasMany(() => Skill)
    skills: Skill[];
}
