import {
    Injectable,
    InternalServerErrorException,
    Logger,
    NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { GoogleUser } from './google.model';
import { GoogleUserCreationAttributes } from './dto/createGoogleUser.dto';
import { where } from 'sequelize';

@Injectable()
export class GoogleServices {
    private readonly logger = new Logger(GoogleServices.name);

    constructor(
        @InjectModel(GoogleUser)
        private readonly googleUserModel: typeof GoogleUser
    ) { }

    private handleError(context: string, error: any) {
        this.logger.error(
            `❌ ${context} failed: ${error.message}`,
            error.stack
        );
        throw new InternalServerErrorException(
            `An error occurred while processing ${context}`,
            { cause: error }
        );
    }

    async addGoogleUser2database(data: GoogleUserCreationAttributes) {
        try {
            if (!data?.userId || !data?.serviceName) {
                throw new Error(
                    `Missing required fields: userId=${data?.userId}, serviceName=${data?.serviceName}`
                );
            }

            const userData = {
                ...data,
                userId: String(data.userId),
                serviceName: String(data.serviceName)
            };
            const sanitizedData = Object.fromEntries(
                Object.entries(userData).filter(([_, v]) => v !== undefined)
            ) as GoogleUserCreationAttributes;



            const existingUser = await this.googleUserModel.findOne({
                where: {
                    userId: sanitizedData.userId,
                    serviceName: sanitizedData.serviceName,
                    email: sanitizedData.email,
                }
            });
            let googleUser = existingUser;
            if (existingUser) {
                this.logger.log(
                    `🔄 Updating existing Google user: ${data.email}`
                );
                await existingUser.update(sanitizedData);
            } else {
                this.logger.log(`✅ Created new Google user: ${data.email}`);
                googleUser = await this.googleUserModel.create(sanitizedData);
            }

            return googleUser;
        } catch (error) {
            throw new Error(error)
            this.handleError('addGoogleUser2database', error);
        }
    }

    async findGoogleUserById(
        userId: string,
        serviceName: string,
        userEmail?: string
    ) {
        // Build the where clause dynamically
        const whereClause: any = { userId, serviceName };

        if (userEmail) {
            whereClause.email = userEmail;
        }

        const user = await this.googleUserModel.findOne({
            where: whereClause
        });

        if (user) {
            return user;
        }

        throw new NotFoundException(
            `${serviceName} user with ID ${userId}${userEmail ? ` and email ${userEmail}` : ''} not found`
        );
    }


    async findGoogleUser(email: string, serviceName: string) {
        const user = await this.googleUserModel.findOne({
            where: { email, serviceName }
        });
        if (user) {
            return user;
        }
        throw new NotFoundException(
            `Google user with email ${email} not found`
        );
    }

    async findAllUserByService(serviceName: string) {
        return await this.googleUserModel.findAll({ where: { serviceName } });
    }

    async updateGoogleUser(
        email: string,
        serviceName: string,
        data: Partial<GoogleUser>
    ): Promise<GoogleUser> {
        const user = await this.googleUserModel.findOne({
            where: { email, serviceName }
        });

        if (user) {
            return await user.update(data);
        }
        throw new Error('User not found');
    }

    async deleteGoogleUser(email: string, serviceName: string): Promise<void> {
        const user = await this.googleUserModel.findOne({
            where: { email, serviceName }
        });

        if (user) {
            await user.destroy();
        } else {
            throw new Error('User not found');
        }
    }

    async getAllMyAccounts(userId: string, serviceName: string) {
        const accounts = await this.googleUserModel.findAll({
            where: { userId, serviceName }
        });

        this.logger.log(
            { operation: 'getAllMyAccounts', userId, count: accounts.length },
            `Fetched ${accounts.length} ${serviceName} account(s) for user`
        );

        return accounts;
    }

    // Fetch all users in the database
    async getAllUsersInDb(): Promise<GoogleUser[]> {
        return await this.googleUserModel.findAll();
    }

    // Update a user by ID
    async updateGoogleUserById(
        id: string,
        data: Partial<GoogleUser>
    ): Promise<GoogleUser> {
        const user = await this.googleUserModel.findByPk(id);
        if (!user) throw new NotFoundException(`User with id ${id} not found`);

        return await user.update(data);
    }

}
