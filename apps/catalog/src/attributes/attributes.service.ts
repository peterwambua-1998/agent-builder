import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ConflictException,
    Inject
} from '@nestjs/common';
import type { CreateAttributeDto } from './dto/create-attribute.dto';
import type { UpdateAttributeDto } from './dto/update-attribute.dto';
import { Attribute } from '../models/attribute.model';
import { AttributeOption } from '../models/attribute-option.model';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize';
import { CategoryAttribute } from '../models/category-attribute.model';
import { VariantAttributeValue } from '../models/variant-attribute-value.model';
import { AttributeGroup } from '../models/attribute-group.model';
import { Op } from 'sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
@Injectable()
export class AttributesService {
    constructor(
        @InjectModel(Attribute)
        private attributeModel: typeof Attribute,
        @InjectModel(AttributeOption)
        private attributeModelOptions: typeof AttributeOption,
        @InjectModel(CategoryAttribute)
        private categoryAttributeModel: typeof CategoryAttribute,
        @InjectModel(VariantAttributeValue)
        private variantAttributeValue: typeof VariantAttributeValue,
        @InjectModel(AttributeGroup)
        private attributeGroupModel: typeof AttributeGroup,
        @Inject('PROJECT_SERVICE')
        private projectClient: ClientProxy
    ) {}

    async create(createAttributeDto: any, userId: string): Promise<Attribute> {
        try {
            const { options } = createAttributeDto;

            // Validate required fields
            if (!createAttributeDto.displayName?.trim()) {
                throw new BadRequestException('Display name is required');
            }

            if (!createAttributeDto.type?.trim()) {
                throw new BadRequestException('Attribute type is required');
            }

            // Validate groupId if provided and not empty
            if (
                createAttributeDto.groupId &&
                createAttributeDto.groupId.trim() &&
                !createAttributeDto.groupId.startsWith('{{') &&
                !this.isValidUUID(createAttributeDto.groupId)
            ) {
                throw new BadRequestException('Invalid group ID format');
            }

            // Validate projectId if provided and not empty
            if (
                createAttributeDto.projectId &&
                createAttributeDto.projectId.trim() &&
                !createAttributeDto.projectId.startsWith('{{') &&
                !this.isValidUUID(createAttributeDto.projectId)
            ) {
                throw new BadRequestException('Invalid project ID format');
            }

            // ensure project exists

            let project = await firstValueFrom(
                this.projectClient.send('project.getById', {
                    id: createAttributeDto.projectId,
                    userId: userId
                })
            );

            if (!project) {
                throw new NotFoundException('project not found');
            }

            // Clean up template variables before saving
            const cleanDto = {
                ...createAttributeDto,
                projectId: createAttributeDto.projectId,
                groupId: createAttributeDto.groupId?.startsWith('{{')
                    ? null
                    : createAttributeDto.groupId,
                userId
            };

            const attribute = await this.attributeModel.create(cleanDto);

            if (options && Array.isArray(options) && options.length > 0) {
                const attributeOptions = options.map((option, index) => ({
                    id: Sequelize.literal('gen_random_uuid()'),
                    attributeId: attribute.id,
                    value: option.value,
                    displayName: option.displayName,
                    colorHex: option.colorHex,
                    imageUrl: option.imageUrl,
                    displayOrder: option.displayOrder || index
                }));

                console.log('attributeOptions==', attributeOptions);

                await this.attributeModelOptions.bulkCreate(attributeOptions);
            }

            return attribute;
        } catch (error) {
            throw error;
        }
    }

    async findAll(
        projectId: string,
        userId: string,
        groupId?: string
    ): Promise<Attribute[]> {
        try {
            const where: any = {};

            if (!userId || !projectId) {
                throw new BadRequestException(
                    'Bad request either userId and projectId is required'
                );
            }

            let project = await firstValueFrom(
                this.projectClient.send('project.getById', {
                    id: projectId,
                    userId: userId
                })
            );

            if (!project) {
                throw new NotFoundException('project not found');
            }

            // Validate UUIDs if provided
            if (!this.isValidUUID(projectId)) {
                throw new BadRequestException('Invalid project ID format');
            }
            where.projectId = projectId;

            if (groupId) {
                if (!this.isValidUUID(groupId)) {
                    throw new BadRequestException('Invalid group ID format');
                }
                where.groupId = groupId;
            }

            const attributes = await this.attributeModel.findAll({
                where,
                include: [
                    {
                        model: AttributeOption,
                        required: false // LEFT JOIN instead of INNER JOIN
                    },
                    {
                        model: AttributeGroup
                    }
                ],
                order: [['displayOrder', 'ASC']]
            });

            return attributes;
        } catch (error) {
            if (error instanceof BadRequestException) {
                throw error;
            }
            throw new Error(`Failed to retrieve attributes: ${error.message}`);
        }
    }

    async findOne(id: string): Promise<Attribute> {
        try {
            // Validate UUID format
            if (!this.isValidUUID(id)) {
                throw new BadRequestException('Invalid attribute ID format');
            }

            const attribute = await this.attributeModel.findByPk(id, {
                include: [
                    {
                        model: AttributeOption,
                        required: false
                    }
                ]
            });

            if (!attribute) {
                throw new NotFoundException(
                    `Attribute with ID ${id} not found`
                );
            }

            return attribute;
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            throw new Error(`Failed to retrieve attribute: ${error.message}`);
        }
    }

    async update(id: string, updateAttributeDto: any): Promise<Attribute> {
        try {
            console.log('updateAttributeDto', updateAttributeDto);

            const {
                groupId,
                name,
                displayName,
                type,
                description,
                isRequired,
                isFilterable,
                isComparable,
                isVisibleOnFrontend,
                displayOrder,
                options
            } = updateAttributeDto;

            const attribute = await this.attributeModel.findByPk(id);

            if (!attribute) {
                throw new NotFoundException('attribute cannot be found');
            }

            // Check if attribute group exists if changing groupId
            if (groupId && groupId !== attribute.groupId) {
                const attributeGroup =
                    await this.attributeGroupModel.findByPk(groupId);
                if (!attributeGroup) {
                    throw new NotFoundException('attribute group not found');
                }
            }

            await attribute.update({
                groupId: groupId !== undefined ? groupId : attribute.groupId,
                projectId: attribute.projectId,
                attributeName: name || attribute.attributeName,
                displayName: displayName || attribute.displayName,
                type: type || attribute.type,
                description:
                    description !== undefined
                        ? description
                        : attribute.description,
                isRequired:
                    isRequired !== undefined
                        ? isRequired
                        : attribute.isRequired,
                isFilterable:
                    isFilterable !== undefined
                        ? isFilterable
                        : attribute.isFilterable,
                isComparable:
                    isComparable !== undefined
                        ? isComparable
                        : attribute.isComparable,
                isVisibleOnFrontend:
                    isVisibleOnFrontend !== undefined
                        ? isVisibleOnFrontend
                        : attribute.isVisibleOnFrontend,
                displayOrder:
                    displayOrder !== undefined
                        ? displayOrder
                        : attribute.displayOrder
            });

            // Update or create attribute options if provided
            if (options && Array.isArray(options) && options.length > 0) {
                // Delete existing options that are not in the updated list
                if (options.some((option) => option.id)) {
                    const optionIds = options
                        .filter((option) => option.id)
                        .map((option) => option.id);
                    await AttributeOption.destroy({
                        where: {
                            attributeId: id,
                            id: { [Op.notIn]: optionIds }
                        }
                    });
                }

                // Update or create options
                for (const [index, option] of options.entries()) {
                    if (option.id) {
                        // Update existing option
                        await AttributeOption.update(
                            {
                                value: option.value,
                                displayName: option.displayName,
                                colorHex:
                                    option.colorHex !== undefined
                                        ? option.colorHex
                                        : null,
                                imageUrl:
                                    option.imageUrl !== undefined
                                        ? option.imageUrl
                                        : null,
                                displayOrder: option.displayOrder || index
                            },
                            {
                                where: { id: option.id, attributeId: id }
                            }
                        );
                    } else {
                        // Create new option
                        await AttributeOption.create({
                            id: Sequelize.literal('gen_random_uuid()'),
                            attributeId: id,
                            value: option.value,
                            displayName: option.displayName,
                            colorHex: option.colorHex,
                            imageUrl: option.imageUrl,
                            displayOrder: option.displayOrder || index
                        });
                    }
                }
            }

            // Return the updated attribute with relations
            return this.findOne(id);
        } catch (error) {
            console.log('error update attribute', error);
            throw error;
        }
    }

    async remove(id: string): Promise<void> {
        try {
            // Validate UUID format
            if (!id) {
                throw new BadRequestException('Invalid attribute ID format');
            }

            const categoryAttributeCount =
                await this.categoryAttributeModel.count({
                    where: { attributeId: id }
                });

            if (categoryAttributeCount > 0) {
                throw new ConflictException(
                    'Cannot delete attribute that is used in categories. Please remove attribute from categories first.'
                );
            }

            // Check if attribute is used in any product variant
            const variantAttributeCount =
                await this.variantAttributeValue.count({
                    where: { attributeId: id }
                });

            if (variantAttributeCount > 0) {
                throw new ConflictException(
                    'Cannot delete attribute that is used in product variants. Please remove attribute from variants first.'
                );
            }

            await this.attributeModelOptions.destroy({
                where: { attributeId: id }
            });

            const attribute = await this.attributeModel.findByPk(id);
            if (attribute) {
                await attribute.destroy();
            }
        } catch (error) {
            throw error;
        }
    }

    private isValidUUID(id: string): boolean {
        return typeof id === 'string' && id.trim().length > 0;
    }
}
