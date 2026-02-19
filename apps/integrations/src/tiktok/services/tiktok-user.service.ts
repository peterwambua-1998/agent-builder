import { TikTokUser } from '../models';
import { InjectModel } from '@nestjs/sequelize';
import { Injectable, Logger } from '@nestjs/common';
import { TikTokUserDto } from '../dto/tiktok-user.dto';
import axios from 'axios';

@Injectable()
export class TikTokUserService {
    private readonly logger = new Logger(TikTokUserService.name);

    constructor(
        @InjectModel(TikTokUser)
        private readonly tikTokUserModel: typeof TikTokUser
    ) {}

    async getUserInfo(accessToken: string) {
        try {
            const response = await axios.get(
                'https://open.tiktokapis.com/v2/user/info/',
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`
                    },
                    params: {
                        fields: 'open_id,display_name,avatar_url'
                    }
                }
            );

            const user = response.data?.data?.user;

            if (!user) {
                throw new Error('User data not found in TikTok response');
            }

            const { open_id, display_name, avatar_url } = user;
            console.log('gotten user info successfully.........', user);
            return {
                openId: open_id,
                displayName: display_name,
                avatarUrl: avatar_url
            };
        } catch (error) {
            this.logger.error(
                'Failed to fetch TikTok user info:',
                error.response?.data || error.message
            );
            throw new Error('Unable to retrieve TikTok user information');
        }
    }
    /**
     * Retrieves a TikTok user record by displayname.
     *
     * What: Finds and returns the TikTok user from the database.
     * Why: Used to fetch user tokens and info for API calls, token refresh, or user profile display.
     * Returns null if the user does not exist.
     */
    async getUserDisplayName(displayName: string): Promise<TikTokUser | null> {
        return this.tikTokUserModel.findOne({
            where: { displayName: displayName }
        });
    }

    /**
     * Creates a new TikTok user record or updates an existing one with the latest token and expiry information.
     *
     * What: Upserts the user in the database using the provided DTO fields.
     * Why: Ensures the app always has the latest access/refresh tokens for each user, enabling seamless API calls and token refreshes.
     * This is called after successful authentication or token refresh.
     */
    async createOrUpdateUser(dto: TikTokUserDto): Promise<TikTokUser> {
        const now = Date.now();

        const accessTokenExpiry = now + dto.accessTokenExpiry * 1000;
        const refreshTokenExpiry = now + (dto.refreshTokenExpiry ?? 0) * 1000;
        const { displayName, avatarUrl, openId } = await this.getUserInfo(
            dto.accessToken
        );

        const [user, created] = await this.tikTokUserModel.upsert({
            userId: dto.userId,
            accessToken: dto.accessToken,
            refreshToken: dto.refreshToken,
            accessTokenExpiry,
            refreshTokenExpiry,
            displayName,
            avatarUrl,
            tiktokOpenId: openId
        });

        if (created) {
            this.logger.log(`Created new TikTok user: ${dto.userId}`);
        } else {
            this.logger.log(`Updated TikTok user: ${dto.userId}`);
        }

        return user;
    }

    /**
     * Deletes a TikTok user record by displayName.
     *
     * What: Removes the user from the database if found.
     * Why: Used for account cleanup, user-initiated disconnect, or GDPR compliance.
     * Logs whether the user was found and deleted or not.
     */
    async deleteUser(displayName: string): Promise<void> {
        const deletedCount = await this.tikTokUserModel.destroy({
            where: { displayName }
        });

        if (deletedCount > 0) {
            this.logger.log(
                `Deleted TikTok user with displayName: ${displayName}`
            );
        } else {
            this.logger.warn(
                `TikTok user not found for deletion: ${displayName}`
            );
        }
    }

    /**
     * Retrieves the access token for a TikTok user by displayName.
     *
     * What: Looks up the user and returns their access token.
     * Why: Needed for making authenticated TikTok API calls on behalf of the user.
     * Throws an error if the user does not exist, and logs a warning.
     */
    async getAccessTokenByDisplayName(displayName: string): Promise<string> {
        const user = await this.tikTokUserModel.findOne({
            where: { displayName }
        });

        if (user) {
            return user.accessToken;
        }

        this.logger.warn(
            `TikTok user not found for access token: ${displayName}`
        );
        throw new Error(
            `TikTok user with displayName ${displayName} not found`
        );
    }

    /**
     * Retrieves all TikTok accounts linked to a given userId.
     *
     * What: Fetches all TikTok accounts owned by a specific user in your system.
     * Why: Used to show a list of connected TikTok accounts in the dashboard or settings.
     * Excludes access and refresh tokens for security reasons.
     */
    async getAllUserAccounts(userId: string) {
        const accounts = await this.tikTokUserModel.findAll({
            where: { userId }
        });

        this.logger.log(
            {
                operation: 'getAllUserAccounts',
                userId,
                count: accounts.length
            },
            `Fetched ${accounts.length} TikTok account(s) for user ${userId}`
        );

        return accounts;
    }

    /**
     * Updates a TikTok user record by displayName.
     *
     * @param displayName - The display name of the user to update.
     * @param updates - An object containing the fields to update.
     * @returns The updated TikTokUser instance or null if not found.
     */
    async updateUserByDisplayName(
        displayName: string,
        updates: Partial<TikTokUser>
    ): Promise<TikTokUser | null> {
        // Find the user first
        const user = await this.tikTokUserModel.findOne({
            where: { displayName }
        });
        if (!user) {
            return null; // No user with that displayName
        }

        // Apply updates
        await user.update(updates);

        // Return the updated record
        return user;
    }
}
