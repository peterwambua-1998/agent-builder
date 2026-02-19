import {
    Injectable,
    Logger,
    NotFoundException,
    InternalServerErrorException,
    BadRequestException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { EmbeddingProvider } from '../models/embeddingllMProvider.model';

@Injectable()
export class EmbeddingProviderService {
    private readonly logger = new Logger(EmbeddingProviderService.name);

    constructor(
        @InjectModel(EmbeddingProvider)
        private providerModel: typeof EmbeddingProvider
    ) {}

    /* -------------------------------------------------------
       CENTRAL ERROR HANDLER
    -------------------------------------------------------- */
    private handleError(error: any, context: string) {
        this.logger.error(
            `[${context}] Error: ${error.message}`,
            error.stack || ''
        );

        // Sequelize validation or unique constraint errors
        if (error.name === 'SequelizeValidationError') {
            throw new BadRequestException(error.errors.map((e) => e.message));
        }

        if (error.name === 'SequelizeUniqueConstraintError') {
            throw new BadRequestException(
                'A provider with this name already exists.'
            );
        }

        if (error instanceof NotFoundException) {
            throw error; // already a proper HTTP error
        }

        // Fallback
        throw new InternalServerErrorException(
            'An unexpected error occurred. Please try again.'
        );
    }

    /* -------------------------------------------------------
       CREATE
    -------------------------------------------------------- */
    async create(dto: any) {
        try {
            this.logger.log('Creating provider: ' + dto.name);
            return await this.providerModel.create(dto);
        } catch (error) {
            this.handleError(error, 'create');
        }
    }

    /* -------------------------------------------------------
       FIND ALL
    -------------------------------------------------------- */
    async findAll() {
        try {
            this.logger.log('Fetching all providers');
            return await this.providerModel.findAll();
        } catch (error) {
            this.handleError(error, 'findAll');
        }
    }

    /* -------------------------------------------------------
       FIND ONE
    -------------------------------------------------------- */
    async findOne(id: string) {
        try {
            this.logger.log(`Fetching provider ID: ${id}`);

            const provider = await this.providerModel.findByPk(id, {
                include: { all: true }
            });

            if (!provider) {
                throw new NotFoundException(`Provider with id ${id} not found`);
            }

            return provider;
        } catch (error) {
            this.handleError(error, 'findOne');
        }
    }

    /* -------------------------------------------------------
       UPDATE
    -------------------------------------------------------- */
    async update(id: string, dto: any) {
        try {
            this.logger.log(`Updating provider ID: ${id}`, { dto });

            const provider = await this.findOne(id);
            if (!provider) return { message: 'No provider found' };
            await provider.update(dto);
            await provider.reload();

            this.logger.log(`Provider updated successfully: ${id}`);
            return provider;
        } catch (error) {
            this.handleError(error, 'update');
        }
    }

    /* -------------------------------------------------------
       DELETE
    -------------------------------------------------------- */
    async remove(id: string) {
        try {
            this.logger.warn(`Deleting provider ID: ${id}`);

            const provider = await this.findOne(id);
            if (!provider) return { message: 'No provider found' };
            await provider.destroy(); // CASCADE deletes children

            this.logger.log(`Provider deleted: ${id}`);
            return { message: 'Provider deleted successfully' };
        } catch (error) {
            this.handleError(error, 'remove');
        }
    }
}
