import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { YoutubeCredential } from '../models';
import { Op } from 'sequelize';

@Injectable()
export class YoutubeCredentialsService {
    constructor(
        @InjectModel(YoutubeCredential)
        private readonly youtubeCredentialsModel: typeof YoutubeCredential
    ) { }

    async saveUserCredentials(
        userId: string,
        clientId: string,
        clientSecret: string,
        accessToken?: string,
        refreshToken?: string
    ) {
        const payload: Partial<YoutubeCredential> = {
            userId,
            clientId,
            clientSecret
        };
        if (typeof accessToken === 'string') payload.accessToken = accessToken;
        if (typeof refreshToken === 'string')
            payload.refreshToken = refreshToken;
        console.log({ payload });
        const existCred = await this.youtubeCredentialsModel.findOne
        return this.youtubeCredentialsModel.upsert(payload);
    }

    async updateTokens(userId: string, data: any) {
        const email = data.email

        await this.youtubeCredentialsModel.update(
            { ...data },
            { where: { userId } }
        );
        return 'Successfully Updated';
    }

    async getUserCredentials({
        email,
        userId
    }: {
        email?: string;
        userId?: string;
    }): Promise<YoutubeCredential | null> {
        if (!email && !userId) {
            throw new Error('Either email or userId must be provided.');
        }

        const conditions: any[] = [];
        if (email) conditions.push({ email });
        if (userId) conditions.push({ userId });

        return this.youtubeCredentialsModel.scope().findOne({
            where: {
                [Op.or]: conditions
            }
        });
    }

    async deleteCredentials(email: string): Promise<void> {
        const deleted = await this.youtubeCredentialsModel.destroy({
            where: { email }
        });
        if (deleted === 0) {
            throw new NotFoundException('No credentials found to delete');
        }
    }
}
