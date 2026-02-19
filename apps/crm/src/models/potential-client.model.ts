import { Table, Column, Model, DataType, HasMany } from 'sequelize-typescript';
import { PotentialContact } from './potential-contact.model';

export enum clientTypeEnum {
    INDIVIDUAL = 'Individual',
    BUSINESS = 'Business',
    GOVERNMENT = 'Government',
    NONPROFIT = 'Non-Profit'
}

@Table({ tableName: 'potential-client', timestamps: true })
export class PotentialClient extends Model {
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
        type: DataType.STRING
    })
    declare status: string;

    @Column({
        type: DataType.INTEGER
    })
    declare assignedAccountManager: number;

    @HasMany(() => PotentialContact)
    declare potentialContact: PotentialContact;
}
