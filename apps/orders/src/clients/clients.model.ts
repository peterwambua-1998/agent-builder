import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany
} from 'sequelize-typescript';
import { clientTypeEnum } from './enums/clientType.enum';
import { ClientNote } from '../client-notes/client-notes.model';
import { Contact } from '../contacts/contacts.model';
import { ClientDocument } from '../client-documents/client-documents.model';
import { Order } from '../order/models/order.model';
import { Invoice } from '../invoices/models/invoice.model';

@Table({ tableName: 'clients', timestamps: true })
export class Client extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.UUID,
        unique: true,
        defaultValue: DataType.UUIDV4
    })
    declare clientNumber: string;

    @Column({
        type: DataType.UUID,
        allowNull: false,
        defaultValue: DataType.UUIDV4
    })
    declare projectId: string;

    @Column({
        type: DataType.ENUM(...Object.values(clientTypeEnum))
    })
    declare clientType: string;

    @Column({
        type: DataType.STRING
    })
    declare businessName: string;

    @Column({
        type: DataType.STRING
    })
    declare taxId: string;

    @Column({
        type: DataType.STRING
    })
    declare industry: string;

    @Column({
        type: DataType.STRING
    })
    declare website: string;

    @Column({
        type: DataType.DECIMAL,
        allowNull: true
    })
    declare creditLimit: number;

    @Column({
        type: DataType.STRING
    })
    declare paymentTerms: string;

    @Column({
        type: DataType.STRING
    })
    declare status: string;

    @Column({
        type: DataType.INTEGER
    })
    declare assignedAccountManager: number;

    @HasMany(() => ClientNote)
    declare clientNotes: ClientNote;

    @HasMany(() => Contact)
    declare contacts: Contact;

    @HasMany(() => ClientDocument)
    declare clientDocuments: ClientDocument;

    @HasMany(() => Order)
    declare orders: Order[];

    @HasMany(() => Invoice)
    declare invoices: Invoice[];
}
