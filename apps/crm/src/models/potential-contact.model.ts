import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { PotentialClient } from './potential-client.model';

@Table({ tableName: 'potential-contact', timestamps: true })
export class PotentialContact extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => PotentialClient)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare potentialClientId: string;

    @Column({
        type: DataType.STRING
    })
    declare name: string;

    @Column({
        type: DataType.STRING
    })
    declare phone: string;

    @Column({
        type: DataType.STRING
    })
    declare email: string;

    @Column({
        type: DataType.TEXT
    })
    declare physicalAddress: string;

    @Column({
        type: DataType.STRING
    })
    declare position: string;

    @Column({
        type: DataType.STRING
    })
    declare department: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: true
    })
    declare decisionMaker: boolean;

    @Column({
        type: DataType.STRING
    })
    declare preferredContactChannel: string;

    @Column({
        type: DataType.DATE
    })
    declare lastInteractionDate: Date;

    // Relationships
    @BelongsTo(() => PotentialClient)
    declare potentialClient: PotentialClient;
}
