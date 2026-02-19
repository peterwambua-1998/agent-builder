import {
    BelongsTo,
    Column,
    DataType,
    ForeignKey,
    Model,
    Table
} from 'sequelize-typescript';
import { Contact } from '../contacts/contacts.model';
import { Tag } from '../tags/tags.model';

@Table({ tableName: 'contactTags' })
export class ContactTag extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Contact)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare contactId: string;

    @ForeignKey(() => Tag)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare tagId: string;

    // Relationships
    @BelongsTo(() => Contact)
    declare contact: Contact;

    @BelongsTo(() => Tag)
    declare tag: Tag;
}
