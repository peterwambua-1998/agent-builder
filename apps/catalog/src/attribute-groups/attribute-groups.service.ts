import {
    Injectable,
    NotFoundException,
    BadRequestException,
    Inject
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import type { CreateAttributeGroupDto } from './dto/create-attribute-group.dto';
import type { UpdateAttributeGroupDto } from './dto/update-attribute-group.dto';
import { AttributeGroup } from '../models/attribute-group.model';
import { Attribute } from '../models/attribute.model';
import { firstValueFrom } from 'rxjs';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class AttributeGroupsService {
    constructor(
        @InjectModel(AttributeGroup)
        private attributeGroupModel: typeof AttributeGroup,
        @Inject('PROJECT_SERVICE')
        private projectClient: ClientProxy
    ) {}

    private async ensureProjectExists(userId: string, projectId: string) {
        let project = await firstValueFrom(
            this.projectClient.send('project.getById', {
                id: projectId,
                userId
            })
        );

        if (!project) {
            throw new NotFoundException('Project was not found');
        }

        return project;
    }

    async create(
        createAttributeGroupDto: CreateAttributeGroupDto,
        userId: string
    ): Promise<AttributeGroup> {
        try {
            // Validate required fields
            if (!createAttributeGroupDto.projectId) {
                throw new BadRequestException('Project ID is required');
            }

            if (!createAttributeGroupDto.attributeGroupName?.trim()) {
                throw new BadRequestException(
                    'Attribute group name is required'
                );
            }

            // ENSURE PROJECT EXISTS
            await this.ensureProjectExists(
                userId,
                createAttributeGroupDto.projectId
            );

            // Set default values for optional fields
            const dataToCreate = {
                ...createAttributeGroupDto,
                projectId: createAttributeGroupDto.projectId,
                description: createAttributeGroupDto.description || '',
                isRequired: createAttributeGroupDto.isRequired ?? false,
                displayOrder: createAttributeGroupDto.displayOrder ?? 0,
                userId
            };

            const attributeGroup =
                await this.attributeGroupModel.create(dataToCreate);

            return attributeGroup;
        } catch (error) {
            console.log(error);

            // Re-throw known errors
            if (error instanceof BadRequestException) {
                throw error;
            }

            // Handle Sequelize errors
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw error; // Let controller handle this with specific message
            }

            if (
                error.name === 'SequelizeValidationError' ||
                error.name === 'SequelizeUniqueConstraintError'
            ) {
                throw new BadRequestException(
                    'Invalid input data or duplicate entry'
                );
            }

            throw error;
        }
    }

    async findAll(
        userId: string,
        projectId?: string
    ): Promise<AttributeGroup[]> {
        try {
            if (!projectId) {
                throw new BadRequestException('Project Id is not included');
            }

            await this.ensureProjectExists(userId, projectId);

            const where = { projectId, userId };

            return await this.attributeGroupModel.findAll({
                where,
                include: [Attribute],
                order: [['displayOrder', 'ASC']]
            });
        } catch (error) {
            throw new BadRequestException(
                'Failed to retrieve attribute groups'
            );
        }
    }

    async findOne(id: string): Promise<AttributeGroup> {
        try {
            const attributeGroup = await this.attributeGroupModel.findByPk(id, {
                include: [Attribute]
            });

            if (!attributeGroup) {
                throw new NotFoundException(
                    `Attribute group with ID '${id}' not found`
                );
            }

            return attributeGroup;
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new BadRequestException('Failed to retrieve attribute group');
        }
    }

    async update(
        id: string,
        updateAttributeGroupDto: UpdateAttributeGroupDto
    ): Promise<AttributeGroup> {
        try {
            const attributeGroup = await this.findOne(id);
            await attributeGroup.update(updateAttributeGroupDto);
            return await this.findOne(id);
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            if (
                error.name === 'SequelizeValidationError' ||
                error.name === 'SequelizeUniqueConstraintError'
            ) {
                throw new BadRequestException(
                    'Invalid input data or duplicate entry'
                );
            }
            throw new BadRequestException('Failed to update attribute group');
        }
    }

    async remove(id: string): Promise<void> {
        try {
            const attributeGroup = await this.findOne(id);
            await attributeGroup.destroy();
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new BadRequestException('Failed to delete attribute group');
        }
    }
}
