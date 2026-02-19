import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';
import { SipTrunk } from './sip-trunk.model';

@Table({
    tableName: 'sip_dids',
    timestamps: true,
    indexes: [
        { fields: ['userId'] },
        { fields: ['projectId'] },
        { fields: ['userId', 'projectId'] },
        { fields: ['phoneNumber'] },
        { fields: ['projectId', 'phoneNumber'], unique: true },
        { fields: ['sipTrunkId'] }
    ]
})
export class SipDid extends Model {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    declare id: string;

    // The user who added this DID
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    // The project this DID belongs to
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    // Which trunk this DID is attached to
    @ForeignKey(() => SipTrunk)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare sipTrunkId: string;

    // The actual phone number, e.g. '+19785033847'
    @Column({
        type: DataType.STRING(20),
        allowNull: false
    })
    declare phoneNumber: string;

    // Where inbound calls on this number go: 'extension' | 'ivr' | 'queue'
    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'extension'
    })
    declare inboundRoute: string;

    // Target for the route, e.g. an extension name or IVR id
    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    declare routeTarget: string | null;

    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'active'
    })
    declare status: string;

    @BelongsTo(() => SipTrunk)
    declare sipTrunk: SipTrunk;
}