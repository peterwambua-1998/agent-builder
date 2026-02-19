import { Column, DataType, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'projects',
    timestamps: true
})
export class Project extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare description: string;

    // status can be 'active', 'archived', 'draft'
    @Column({
        type: DataType.ENUM('active', 'archived', 'draft'),
        defaultValue: 'draft',
        allowNull: false
    })
    declare status: 'active' | 'archived' | 'draft';

    // isPubic indicates if the project is public or private
    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false,
        allowNull: false
    })
    declare isPublic: boolean;

    //settings is a JSON object that can store various settings for the project
    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare settings: Record<string, any>;
}
