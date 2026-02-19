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
import { Client } from '../clients/clients.model';
import { ContactTag } from '../contact-tags/contact-tags.model';
import { Tag } from '../tags/tags.model';

@Table({ tableName: 'contacts' })
export class Contact extends Model {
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
        allowNull: false,
        defaultValue: DataType.UUIDV4
    })
    declare projectId: string;

    @ForeignKey(() => Client)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare clientId: string;

    @Column({
        type: DataType.STRING
    })
    declare name: string;

    @Column({
        type: DataType.STRING
    })
    declare username: string;

    @Column({
        type: DataType.STRING
    })
    declare profileUrl: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare position: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare department: string;

    @Column({
        type: DataType.STRING
    })
    declare phone: string;

    @Column({
        type: DataType.STRING
    })
    declare email: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare country: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare state: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare town: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare zipCode: string;

    @Column({
        type: DataType.TEXT
    })
    declare physicalAddress: string;

    @Column({
        type: DataType.STRING
    })
    declare preferredContactChannel: string;

    @Column({
        type: DataType.DATE
    })
    declare lastInteractionDate: Date;

    @Column({
        type: DataType.ENUM(
            'phone',
            'email',
            'website',
            'facebook',
            'instagram',
            'tiktok',
            'slack',
            'discord',
            'telegram',
            'whatsapp',
            'lead',
            'agent'
        ),
        allowNull: false
    })
    declare source: string;

    @Column({
        type: DataType.TEXT
    })
    declare note: string;

    // Relationships
    @BelongsTo(() => Client)
    declare client: Client;

    @HasMany(() => ContactTag)
    declare contactTags: ContactTag;

    @BelongsToMany(() => Tag, () => ContactTag)
    declare tags: Tag[];
}
