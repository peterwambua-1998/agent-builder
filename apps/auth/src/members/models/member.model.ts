import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    BelongsToMany,
    Index
} from 'sequelize-typescript';
import { User } from '../../models/user.model';
import { Role } from '../../roles/models/role.model';
import { MemberRole } from './member-role.model';
import { Department } from '../../departments/models/department.model';

@Table({
    tableName: 'members',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['userId', 'email'] // Composite unique index
        }
    ]
})
export class Member extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => User)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @BelongsTo(() => User)
    declare user: User;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare email: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare firstName: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare lastName: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare isActive: boolean;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare phoneNumber: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare region: string;

    // @Column({
    //   type: DataType.STRING,
    //   allowNull: true,
    // })
    // declare department?: string;

    @Column({
        type: DataType.STRING,
        allowNull: false // Stores the hashed password
    })
    declare password: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    skillTypeId: string;

    @Column({
        type: DataType.ARRAY(DataType.UUID),
        allowNull: true
    })
    skillId: string[];

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    roleId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare domainKnowledge: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare trainingStatus: string;

    @Column({
        type: DataType.ENUM('basic', 'intermediate', 'advanced', 'expert'),
        defaultValue: 'basic',
        allowNull: false
    })
    declare proficiencyLevel: 'basic' | 'intermediate' | 'advanced' | 'expert';

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare designationId: string;

    @ForeignKey(() => Department)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare departmentId: string;

    @BelongsTo(() => Department)
    declare department: Department;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare title: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare resetPasswordToken: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare resetPasswordExpires?: Date;

    @BelongsToMany(() => Role, () => MemberRole)
    declare roles: Role[];

    // Method to validate password
    async validatePassword(plainPassword: string): Promise<boolean> {
        const bcrypt = require('bcrypt');
        return await bcrypt.compare(plainPassword, this.password);
    }
}
