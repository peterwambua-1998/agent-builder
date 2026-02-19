import {
    Injectable,
    NotFoundException,
    InternalServerErrorException,
    Logger
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ExternalApi } from '../database-models/external_api.model';
import { EXTERNAL_API_SEED } from '../seed/external-api.seed';
import { API_CREDENTIAL_SEED } from '../seed/credential.seed';
import { ApiCredential } from '../database-models/api_credential.models';
import { API_PERMISSION_SEED } from '../seed/permission.seed';
import { ApiPermission } from '../database-models/api_permission.model';

@Injectable()
export class ExternalApiService {
    private readonly logger = new Logger(ExternalApiService.name);

    constructor(
        @InjectModel(ExternalApi)
        private readonly externalApiModel: typeof ExternalApi,
        @InjectModel(ApiCredential)
        private readonly apiCredentialModel: typeof ApiCredential,
        @InjectModel(ApiPermission)
        private readonly apiPermissionModel: typeof ApiPermission
    ) {}

    /**
     * Centralized error handler for logging and throwing InternalServerErrorException
     */
    private handleError(context: string, error: any): never {
        this.logger.error(`${context}: ${error.message}`, error.stack);
        throw new InternalServerErrorException(`Failed to ${context}`);
    }

    /**
     * Create a new External API
     */
    async create(data: Partial<ExternalApi>): Promise<ExternalApi> {
        try {
            const api = await this.externalApiModel.create(data as ExternalApi);
            this.logger.log(`Created ExternalApi: ${api.id}`);
            return api;
        } catch (error) {
            this.handleError('create ExternalApi', error);
        }
    }

    /**
     * Get all External APIs
     */
    async findAll(): Promise<ExternalApi[]> {
        try {
            const apis = await this.externalApiModel.findAll();
            this.logger.log(`Fetched ${apis.length} ExternalApis`);
            return apis;
        } catch (error) {
            this.handleError('fetch ExternalApis', error);
        }
    }

    /**
     * Get a single External API by ID
     */
    async findOne(id: string): Promise<ExternalApi> {
        try {
            const api = await this.externalApiModel.findByPk(id);
            if (!api) {
                this.logger.warn(`ExternalApi with id ${id} not found`);
                throw new NotFoundException(
                    `ExternalApi with id ${id} not found`
                );
            }
            this.logger.log(`Fetched ExternalApi: ${id}`);
            return api;
        } catch (error) {
            this.handleError('fetch ExternalApi by id', error);
        }
    }

    /**
     * Get External API by slug
     */
    async findBySlug(slug: string): Promise<ExternalApi | null> {
        try {
            const result = await this.externalApiModel.findOne({
                where: { slug, is_active: true }
            });
            if (!result) {
                this.logger.warn(`ExternalApi with slug ${slug} not found`);
                throw new NotFoundException(
                    `ExternalApi with slug ${slug} not found`
                );
            }
            this.logger.log(`Fetched ExternalApi by slug: ${slug}`);
            console.log('result', result);
            return result;
        } catch (error) {
            this.handleError('fetch ExternalApi by slug', error);
        }
    }

    /**
     * Get description of API by slug
     */
    async getDescriptionBySlug(
        slug: string
    ): Promise<{ name: string; icon_url: string; description: string } | null> {
        try {
            const result = await this.externalApiModel.findOne({
                where: { slug }
            });
            if (!result) {
                this.logger.warn(`ExternalApi with slug ${slug} not found`);
                throw new NotFoundException(
                    `ExternalApi with slug ${slug} not found`
                );
            }
            this.logger.log(
                `Fetched description for ExternalApi slug: ${slug}`
            );
            return {
                name: result.name,
                icon_url: result.icon_url,
                description: result.description
            };
        } catch (error) {
            this.handleError('fetch description by slug', error);
        }
    }

    /**
     * Update an existing External API
     */
    async update(id: string, data: Partial<ExternalApi>): Promise<ExternalApi> {
        try {
            const api = await this.findOne(id);
            const updated = await api.update(data);
            this.logger.log(`Updated ExternalApi: ${id}`);
            return updated;
        } catch (error) {
            this.handleError('update ExternalApi', error);
        }
    }

    /**
     * Delete an External API
     */
    async delete(id: string): Promise<void> {
        try {
            const api = await this.findOne(id);
            await api.destroy();
            this.logger.log(`Deleted ExternalApi: ${id}`);
        } catch (error) {
            this.handleError('delete ExternalApi', error);
        }
    }

    async seedExternalApis(): Promise<void> {
        try {
            await this.externalApiModel.sync({ force: true });
            this.logger.log('Seeding External APIs database...');
            await this.externalApiModel.bulkCreate(EXTERNAL_API_SEED as any, {
                ignoreDuplicates: true
            });

            const allApis = await this.externalApiModel.findAll();
            this.logger.log(
                `Fetched ${allApis.length} ExternalApis after insert.`
            );
            const apiSlugToId = {};
            allApis.forEach((api) => {
                apiSlugToId[api.slug] = api.id;
            });

            await Promise.all([
                this.seedApiCredentials(apiSlugToId),
                this.seedApiPermissions(apiSlugToId)
            ]);

            // delete the allApis variable to free memory
            allApis.length = 0;

            this.logger.log(
                '✅ Seeded External APIs, credentials, and permissions successfully.'
            );
        } catch (error) {
            this.handleError('seed External APIs', error);
        }
    }

    private async seedApiCredentials(
        apiSlugToId: Record<string, string>
    ): Promise<void> {
        try {
            this.logger.log('Seeding API credentials...');
            const credentials = Object.entries(API_CREDENTIAL_SEED).flatMap(
                ([slug, creds]) => {
                    const apiId = apiSlugToId[slug];
                    if (!apiId) {
                        this.logger.warn(
                            `⚠️ No matching ExternalApi found for slug "${slug}", skipping credentials...`
                        );
                        return [];
                    }
                    this.logger.log(`Seeding credentials for ${slug}...`);
                    return creds.map((cred) => ({
                        ...cred,
                        apiId,
                        isActive: true,
                        expiresAt: '2099-12-31'
                    }));
                }
            );
            if (credentials.length > 0) {
                await this.apiCredentialModel.bulkCreate(credentials as any, {
                    ignoreDuplicates: true
                });
                this.logger.log(
                    `Inserted ${credentials.length} ApiCredential records.`
                );
            } else {
                this.logger.warn('No API credentials to insert.');
            }
        } catch (error) {
            this.logger.error('Error seeding API credentials:', error);
        }
    }

    private async seedApiPermissions(
        apiSlugToId: Record<string, string>
    ): Promise<void> {
        try {
            this.logger.log('Seeding API permissions...');
            const permissions = Object.entries(API_PERMISSION_SEED).flatMap(
                ([slug, perms]) => {
                    const apiId = apiSlugToId[slug];
                    if (!apiId) {
                        this.logger.warn(
                            `⚠️ No matching ExternalApi found for slug "${slug}", skipping permissions...`
                        );
                        return [];
                    }
                    this.logger.log(`Seeding permissions for ${slug}...`);
                    return perms.map((perm) => ({
                        ...perm,
                        apiId
                    }));
                }
            );
            if (permissions.length > 0) {
                await this.apiPermissionModel.bulkCreate(permissions as any, {
                    ignoreDuplicates: true
                });
                this.logger.log(
                    `Inserted ${permissions.length} ApiPermission records.`
                );
            } else {
                this.logger.warn('No API permissions to insert.');
            }
        } catch (error) {
            this.logger.error('Error seeding API permissions:', error);
        }
    }
}
