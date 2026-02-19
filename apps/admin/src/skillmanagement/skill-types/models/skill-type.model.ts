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
    tableName: 'skill_types',
    timestamps: true
})
export class SkillType extends Model<SkillType> {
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
    declare name: string;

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

    @AllowNull(true)
    @Column(DataType.TEXT)
    declare description: string;

    @AllowNull(false)
    @Default('basic')
    @Column({
        type: DataType.ENUM('basic', 'intermediate', 'advanced'),
        allowNull: false,
        defaultValue: 'basic'
    })
    declare trainingLevel: 'basic' | 'intermediate' | 'advanced';

    @AllowNull(true)
    @Column({
        type: DataType.ARRAY(DataType.STRING),
        allowNull: true
    })
    declare tags: string[];

    @CreatedAt
    @Column(DataType.DATE)
    declare createdAt: Date;

    @UpdatedAt
    @Column(DataType.DATE)
    declare updatedAt: Date;

    @HasMany(() => Skill)
    declare skills: Skill[];
}
