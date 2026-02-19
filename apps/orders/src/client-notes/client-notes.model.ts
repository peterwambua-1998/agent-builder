import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany
} from 'sequelize-typescript';
import { Client } from '../clients/clients.model';

@Table({ tableName: 'clientNotes' })
export class ClientNote extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Client)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare clientId: string;

    @Column({
        type: DataType.TEXT
    })
    declare noteText: string;

    @Column({
        type: DataType.INTEGER
    })
    declare createdBy: number;

    // Relationships
    @BelongsTo(() => Client)
    declare client: Client;
}
