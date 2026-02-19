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

@Table({ tableName: 'clientDocuments', timestamps: true })
export class ClientDocument extends Model {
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
        type: DataType.STRING
    })
    declare documentType: string;

    @Column({
        type: DataType.STRING
    })
    declare fileName: string;

    @Column({
        type: DataType.STRING
    })
    declare filePath: string;

    @Column({
        type: DataType.INTEGER
    })
    declare uploadedBy: number;

    // Relationships
    @BelongsTo(() => Client)
    declare contact: Client;
}
