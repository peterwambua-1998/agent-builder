import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo,
    HasMany
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';
import { SipProvider } from './sip-provider.model';
import { SipDid } from './sip-did.model';

@Table({
    tableName: 'sip_trunks',
    timestamps: true,
    indexes: [
        { fields: ['userId'] },
        { fields: ['projectId'] },
        { fields: ['userId', 'projectId'] },
        { fields: ['projectId', 'trunkName'], unique: true },
        { fields: ['projectId', 'isPrimary'] },
        { fields: ['status'] }
    ]
})
export class SipTrunk extends Model {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    declare id: string;

    // The user who created this trunk
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    // The project this trunk belongs to
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    // Optional link to sip_providers table
    @ForeignKey(() => SipProvider)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare sipProviderId: string | null;

    // e.g. 'twilio_main', 'safaricom_backup'
    @Column({
         type: DataType.STRING(255),
        allowNull: false
    })
    declare trunkName: string;

    // e.g. 'kodensolutions.pstn.twilio.com'
    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    declare sipServer: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 5060
    })
    declare sipPort: number;

    // 'credentials' or 'ip'
    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'credentials'
    })
    declare authType: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    declare username: string | null;

    // Stored encrypted — encryption handled in the service layer
    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare password: string | null;

    // 'udp' | 'tcp' | 'tls'
    @Column({
        type: DataType.STRING(255),
        allowNull: false,
        defaultValue: 'udp'
    })
    declare transport: string;

    // Comma-separated: 'ulaw,alaw,opus'
    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        defaultValue: 'ulaw'
    })
    declare codecs: string;

    // e.g. 'kodensolutions.pstn.twilio.com'
    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare fromDomain: string | null;

    // The caller ID number shown on outbound calls, e.g. '+19785033847'
    @Column({
       type: DataType.STRING(255),
        allowNull: true
    })
    declare fromNumber: string | null;

    // Only one trunk per project can be primary
    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false
    })
    declare isPrimary: boolean;

    // 'active' | 'disabled' | 'error'
    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'active'
    })
    declare status: string;

    // --- Associations ---
    @BelongsTo(() => SipProvider)
    declare sipProvider: SipProvider;

    @HasMany(() => SipDid)
    declare dids: SipDid[];
}