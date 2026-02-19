import { Optional } from 'sequelize';

export interface OutlookUserAttributes {
    id?: string;
    email: string;
    userId: string;
    fullName: string;
    accessToken: string;
    accountInfo: AccountInfo;
    createdAt?: Date; // <-- Add this
    updatedAt?: Date;
}

export interface OutlookUserCreationAttributes extends Optional<
    OutlookUserAttributes,
    'id'
> {}

export interface AccountInfo {
    homeAccountId: string;
    environment: string;
    tenantId: string;
    username: string;
}
