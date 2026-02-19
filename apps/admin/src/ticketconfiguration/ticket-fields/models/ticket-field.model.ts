import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    AutoIncrement,
    AllowNull
} from 'sequelize-typescript';

export enum FieldType {
    TEXT = 'Text',
    TEXTAREA = 'Textarea',
    DROPDOWN = 'Dropdown',
    CHECKBOX = 'Checkbox',
    RADIO = 'Radio',
    DATE = 'Date',
    NUMBER = 'Number',
    EMAIL = 'Email',
    URL = 'URL',
    FILE = 'File'
}

@Table({
    tableName: 'ticket_fields',
    timestamps: true
})
export class TicketField extends Model<TicketField> {
    @PrimaryKey
    @AutoIncrement
    @Column(DataType.INTEGER)
    declare id: number;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;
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
    declare userId: string;

    @Column({
        type: DataType.ENUM(...Object.values(FieldType)),
        allowNull: false
    })
    type: FieldType;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare required: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare visible: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    declare enabled: boolean;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.DATE,
        field: 'created_at'
    })
    declare created_at: Date;

    @Column({
        type: DataType.DATE,
        field: 'updated_at'
    })
    declare updated_at: Date;
}
