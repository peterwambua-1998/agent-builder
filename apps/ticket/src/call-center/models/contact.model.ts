import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';

@Table({
    tableName: 'contacts',
    timestamps: true,
    indexes: [
        { fields: ['userId', 'projectId'] },
        { fields: ['phoneNumber'] },
        { fields: ['email'] },
        { fields: ['name'] }
    ]
})
export class Contact extends Model {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare userId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare phoneNumber: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare email: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare company: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare notes: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare customFields: Record<string, any>;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        defaultValue: 0
    })
    declare totalCalls: number;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare lastContactedAt: Date;
    metadata: any;
}
