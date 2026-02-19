import { Optional } from 'sequelize';

export interface OutlookUserAttributes {
    id?: string;
    email: string;
    userId: string;
    fullName: string;
    accessToken: string;
}

export interface OutlookUserCreationAttributes extends Optional<
    OutlookUserAttributes,
    'id'
> {}
