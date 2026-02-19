import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import type { CreateVariantAttributeValueDto } from './dto/create-variant-attribute-value.dto';
import type { UpdateVariantAttributeValueDto } from './dto/update-variant-attribute-value.dto';
import { VariantAttributeValue } from '../models/variant-attribute-value.model';
import { Attribute } from '../models/attribute.model';
import { AttributeOption } from '../models/attribute-option.model';

@Injectable()
export class VariantAttributeValuesService {
    constructor(
        @InjectModel(VariantAttributeValue)
        private variantAttributeValueModel: typeof VariantAttributeValue
    ) {}

    async create(
        createVariantAttributeValueDto: CreateVariantAttributeValueDto
    ): Promise<VariantAttributeValue> {
        return this.variantAttributeValueModel.create({
            ...createVariantAttributeValueDto
        });
    }

    async findAll(
        variantId?: string,
        attributeId?: string
    ): Promise<VariantAttributeValue[]> {
        const where: any = {};
        if (variantId) where.variantId = variantId;
        if (attributeId) where.attributeId = attributeId;

        return this.variantAttributeValueModel.findAll({
            where,
            include: [Attribute, AttributeOption]
        });
    }

    async findOne(id: string): Promise<VariantAttributeValue> {
        const value = await this.variantAttributeValueModel.findByPk(id, {
            include: [Attribute, AttributeOption]
        });

        if (!value) {
            throw new NotFoundException(
                `Variant attribute value with ID ${id} not found`
            );
        }

        return value;
    }

    async update(
        id: string,
        updateVariantAttributeValueDto: UpdateVariantAttributeValueDto
    ): Promise<VariantAttributeValue> {
        const value = await this.findOne(id);
        await value.update(updateVariantAttributeValueDto);
        return this.findOne(id);
    }

    async remove(id: string): Promise<void> {
        const value = await this.findOne(id);
        await value.destroy();
    }
}
