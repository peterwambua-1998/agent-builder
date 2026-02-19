import { Optional } from 'sequelize';

// google-user.model.ts
export interface GoogleUserAttributes {
    id?: string;

    email: string;
    fullName: string;
    accessToken: string;
    refreshToken?: string;
    userId: string;
    serviceName: string; // e.g. "gmail", "youtube"
    refreshtokenExpiresAt?: Date;
    accesstokenExpiresAt?: Date;
}

export interface GoogleUserCreationAttributes extends Optional<
    GoogleUserAttributes,
    'id' | 'refreshToken'
> {}
