import {
    Table,
    Column,
    Model,
    DataType,
    HasMany,
    ForeignKey,
    BelongsTo,
    BelongsToMany
} from 'sequelize-typescript';
import { ContactTag } from '../contact-tags/contact-tags.model';
import { Contact } from '../contacts/contacts.model';

@Table({ tableName: 'tags' })
export class Tag extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    // @ForeignKey(() => Project)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING
    })
    declare name: string;

    @Column({
        type: DataType.STRING
    })
    declare color: string;

    // Relationships
    // @BelongsTo(() => Project)
    // project: Project;

    @HasMany(() => ContactTag)
    declare contactTags: ContactTag;

    @BelongsToMany(() => Contact, () => ContactTag)
    declare contacts: Contact[];
}
