import {
    Table,
    Column,
    Model,
    DataType,
    BeforeCreate,
    BeforeUpdate
} from 'sequelize-typescript';
import * as bcrypt from 'bcrypt';

@Table({
    tableName: 'users',
    timestamps: true
})
export class User extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        unique: true,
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
        type: DataType.STRING,
        allowNull: true
    })
    declare password: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare isActive: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare lastLoginAt: Date;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare resetPasswordToken?: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare resetPasswordExpires?: Date;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        unique: true
    })
    declare googleId?: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare avatar?: string;

    @Column({
        type: DataType.ENUM('local', 'google'),
        defaultValue: 'local'
    })
    declare provider: string;

    @BeforeCreate
    @BeforeUpdate
    static async hashPassword(user: User) {
        if (user.password && user.changed('password')) {
            const saltRounds = 10;
            user.password = await bcrypt.hash(user.password, saltRounds);
        }
    }

    async validatePassword(password: string): Promise<boolean> {
        return bcrypt.compare(password, this.password);
    }
}
