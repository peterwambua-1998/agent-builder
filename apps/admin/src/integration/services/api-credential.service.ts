import { Injectable } from '@nestjs/common';
import {
    Logger,
    InternalServerErrorException,
    NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ApiCredential } from '../database-models/api_credential.models';
import { CreationAttributes } from 'sequelize';
import { ExternalApiService } from './external-api.service';
import { EncryptionService } from './encryption.service';

@Injectable()
export class ApiCredentialService {
    private readonly logger = new Logger(ApiCredentialService.name);

    constructor(
        @InjectModel(ApiCredential)
        private readonly apiCredentialModel: typeof ApiCredential,
        private readonly externalApiService: ExternalApiService,
        private readonly encryptionService: EncryptionService
    ) {}

    /**
     * Centralized error handler for logging and throwing InternalServerErrorException
     */
    private handleError(context: string, error: any): never {
        this.logger.error(`${context}: ${error.message}`, error.stack);
        throw new InternalServerErrorException(`Failed to ${context}`);
    }

    async create(
        data: CreationAttributes<ApiCredential>
    ): Promise<ApiCredential> {
        try {
            // Encrypt the credential value before saving
            if (data.credentialValue) {
                data.credentialValue = await this.encryptionService.encrypt(
                    data.credentialValue
                );
            }
            const result = await this.apiCredentialModel.create(data);
            this.logger.log(`Created ApiCredential: ${result.id}`);
            return result;
        } catch (error) {
            this.handleError('create ApiCredential', error);
        }
    }

    async findAll(): Promise<ApiCredential[]> {
        try {
            const result = await this.apiCredentialModel.findAll();
            this.logger.log(`Fetched ${result.length} ApiCredentials`);
            return result;
        } catch (error) {
            this.handleError('fetch all ApiCredentials', error);
        }
    }

    async findById(id: string): Promise<ApiCredential | null> {
        try {
            const result = await this.apiCredentialModel.findByPk(id);
            if (!result) {
                this.logger.warn(`ApiCredential with id ${id} not found`);
                return null;
            }
            this.logger.log(`Fetched ApiCredential: ${id}`);
            return result;
        } catch (error) {
            this.handleError('fetch ApiCredential by id', error);
        }
    }

    async findByApiId(apiId: string): Promise<ApiCredential[]> {
        try {
            const result = await this.apiCredentialModel.findAll({
                where: { apiId }
            });
            this.logger.log(
                `Fetched ${result.length} ApiCredentials for apiId: ${apiId}`
            );
            return result;
        } catch (error) {
            this.handleError('fetch ApiCredentials by apiId', error);
        }
    }

    async findByApiIdAndIsActive(apiId: string): Promise<ApiCredential[]> {
        try {
            const records = await this.apiCredentialModel.findAll({
                where: { apiId, isActive: true }
            });
            // Decrypt only here
            records.forEach((record) => {
                const decrypted = this.encryptionService.decrypt(
                    record.getDataValue('credentialValue')
                );
                record.setDataValue('credentialValue', decrypted);
            });
            this.logger.log(
                `Fetched and decrypted ${records.length} active ApiCredentials for apiId: ${apiId}`
            );
            return records;
        } catch (error) {
            this.handleError('fetch active ApiCredentials by apiId', error);
        }
    }

    async update(
        id: string,
        updateData: Partial<ApiCredential>
    ): Promise<ApiCredential> {
        try {
            this.logger.log(
                `Updating API Credential with ID: ${id}`,
                updateData
            );
            const credential = await this.findById(id);
            if (!credential) {
                this.logger.warn(`API Credential with ID ${id} not found`);
                throw new NotFoundException(
                    `API Credential with ID ${id} not found`
                );
            }
            // Encrypt the credential value before updating
            if (updateData.credentialValue) {
                updateData.credentialValue =
                    await this.encryptionService.encrypt(
                        updateData.credentialValue
                    );
            }
            const updated = await credential.update(updateData);
            this.logger.log(`Updated ApiCredential: ${id}`);
            return updated;
        } catch (error) {
            this.handleError('update ApiCredential', error);
        }
    }

    // find credentials by external API provider
    async findByExternalApiSlug(slug: string): Promise<ApiCredential[]> {
        try {
            const externalApi = await this.externalApiService.findBySlug(slug);
            if (!externalApi) {
                this.logger.warn(`External API with slug ${slug} not found`);
                throw new NotFoundException(
                    `External API with slug ${slug} not found`
                );
            }
            const result = await this.findByApiIdAndIsActive(externalApi.id);
            this.logger.log(
                `Fetched ApiCredentials for external API slug: ${slug}`
            );
            return result;
        } catch (error) {
            this.handleError(
                'fetch ApiCredentials by external API slug',
                error
            );
        }
    }

    async delete(id: string): Promise<number> {
        try {
            const deleted = await this.apiCredentialModel.destroy({
                where: { id }
            });
            this.logger.log(`Deleted ApiCredential: ${id}`);
            return deleted;
        } catch (error) {
            this.handleError('delete ApiCredential', error);
        }
    }
}
