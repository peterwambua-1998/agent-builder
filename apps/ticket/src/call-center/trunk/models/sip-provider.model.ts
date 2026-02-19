import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    HasMany
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';
import { SipTrunk } from './sip-trunk.model';

@Table({
    tableName: 'sip_providers',
    timestamps: true,
    indexes: [
        { fields: ['userId'] },
        { fields: ['projectId'] },
        { fields: ['userId', 'projectId'] },
        { fields: ['providerType', 'status'] }
    ]
})
export class SipProvider extends Model {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    declare id: string;

    // e.g. 'Twilio', 'Safaricom', 'AfricaTalking', 'Custom'
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    // 'system' = Koden-owned, 'tenant' = customer-owned
    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'system'
    })
    declare providerType: string;

    // The user who created / owns this provider entry
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    // NULL if system-owned, otherwise the tenant's projectId
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare projectId: string | null;

    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'active'  // 'active' | 'disabled'
    })
    declare status: string;


    @HasMany(() => SipTrunk)
    declare trunks: SipTrunk[];
}