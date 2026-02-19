import {
    Injectable,
    NotFoundException,
    BadRequestException,
    InternalServerErrorException,
    Logger
} from '@nestjs/common';
import type { CreateAttributeOptionDto } from './dto/create-attribute-option.dto';
import type { UpdateAttributeOptionDto } from './dto/update-attribute-option.dto';
import { AttributeOption } from '../models/attribute-option.model';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class AttributeOptionsService {
    private readonly logger = new Logger(AttributeOptionsService.name);

    constructor(
        @InjectModel(AttributeOption)
        private attributeOptionModel: typeof AttributeOption
    ) {}

    async create(
        createAttributeOptionDto: CreateAttributeOptionDto
    ): Promise<AttributeOption> {
        try {
            this.logger.log(
                `Creating attribute option: ${JSON.stringify(createAttributeOptionDto)}`
            );

            const option = await this.attributeOptionModel.create({
                ...createAttributeOptionDto
            });

            this.logger.log(
                `Successfully created attribute option with ID: ${option.id}`
            );
            return option;
        } catch (error) {
            this.logger.error(
                `Failed to create attribute option: ${error.message}`,
                error.stack
            );

            // Handle specific database errors
            if (error.name === 'SequelizeValidationError') {
                throw new BadRequestException(
                    `Validation failed: ${error.message}`
                );
            } else if (error.name === 'SequelizeUniqueConstraintError') {
                throw new BadRequestException(
                    `Duplicate entry: ${error.message}`
                );
            } else if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw new BadRequestException(
                    `Invalid reference: ${error.message}`
                );
            }

            throw new InternalServerErrorException(
                'Failed to create attribute option'
            );
        }
    }

    async findAll(attributeId?: string): Promise<AttributeOption[]> {
        try {
            const where = attributeId ? { attributeId } : {};

            this.logger.log(
                `Finding attribute options with filter: ${JSON.stringify(where)}`
            );

            const options = await this.attributeOptionModel.findAll({
                where,
                order: [['displayOrder', 'ASC']]
            });

            this.logger.log(`Found ${options.length} attribute options`);
            return options;
        } catch (error) {
            this.logger.error(
                `Failed to find attribute options: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to retrieve attribute options'
            );
        }
    }

    async findOne(id: string): Promise<AttributeOption> {
        try {
            this.logger.log(`Finding attribute option with ID: ${id}`);

            const option = await this.attributeOptionModel.findByPk(id);

            if (!option) {
                this.logger.warn(`Attribute option with ID ${id} not found`);
                throw new NotFoundException(
                    `Attribute option with ID ${id} not found`
                );
            }

            this.logger.log(
                `Successfully found attribute option with ID: ${id}`
            );
            return option;
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }

            this.logger.error(
                `Failed to find attribute option with ID ${id}: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to retrieve attribute option'
            );
        }
    }

    async update(
        id: string,
        updateAttributeOptionDto: UpdateAttributeOptionDto
    ): Promise<AttributeOption> {
        try {
            this.logger.log(
                `Updating attribute option ${id} with data: ${JSON.stringify(updateAttributeOptionDto)}`
            );

            // First, ensure the option exists
            const option = await this.findOne(id);

            // Update the option
            await option.update(updateAttributeOptionDto);

            // Return the updated option (fresh from database)
            const updatedOption = await this.findOne(id);

            this.logger.log(
                `Successfully updated attribute option with ID: ${id}`
            );
            return updatedOption;
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }

            this.logger.error(
                `Failed to update attribute option with ID ${id}: ${error.message}`,
                error.stack
            );

            // Handle specific database errors
            if (error.name === 'SequelizeValidationError') {
                throw new BadRequestException(
                    `Validation failed: ${error.message}`
                );
            } else if (error.name === 'SequelizeUniqueConstraintError') {
                throw new BadRequestException(
                    `Duplicate entry: ${error.message}`
                );
            }

            throw new InternalServerErrorException(
                'Failed to update attribute option'
            );
        }
    }

    async remove(id: string): Promise<void> {
        try {
            this.logger.log(`Deleting attribute option with ID: ${id}`);

            // First, ensure the option exists
            const option = await this.findOne(id);

            // Delete the option
            await option.destroy();

            this.logger.log(
                `Successfully deleted attribute option with ID: ${id}`
            );
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }

            this.logger.error(
                `Failed to delete attribute option with ID ${id}: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to delete attribute option'
            );
        }
    }

    // Additional utility method for checking if an option exists
    async exists(id: string): Promise<boolean> {
        try {
            const option = await this.attributeOptionModel.findByPk(id);
            return !!option;
        } catch (error) {
            this.logger.error(
                `Failed to check if attribute option exists: ${error.message}`,
                error.stack
            );
            return false;
        }
    }

    // Method to get options count for an attribute
    async getCountByAttribute(attributeId: string): Promise<number> {
        try {
            return await this.attributeOptionModel.count({
                where: { attributeId }
            });
        } catch (error) {
            this.logger.error(
                `Failed to count attribute options: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to count attribute options'
            );
        }
    }
}
