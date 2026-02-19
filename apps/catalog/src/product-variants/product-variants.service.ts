import { Injectable, NotFoundException } from '@nestjs/common';
import type { CreateProductVariantDto } from './dto/create-product-variant.dto';
import type { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { ProductVariant } from '../models/product-variant.model';
import { ProductImage } from '../models/product-image.model';
import { VariantAttributeValue } from '../models/variant-attribute-value.model';
import { InjectModel } from '@nestjs/sequelize';
import { Product } from '../models/product.model';

@Injectable()
export class ProductVariantsService {
    constructor(
        @InjectModel(ProductVariant)
        private productVariantModel: typeof ProductVariant
    ) {}

    async create(
        createProductVariantDto: CreateProductVariantDto
    ): Promise<ProductVariant> {
        return this.productVariantModel.create({
            ...createProductVariantDto
        } as any);
    }

    async findAll(productId?: string): Promise<ProductVariant[]> {
        const where = productId ? { productId } : {};

        return this.productVariantModel.findAll({
            where,
            include: [
                { model: ProductImage },
                {
                    model: VariantAttributeValue,
                    include: ['attribute', 'attributeOption']
                }
            ]
        });
    }

    async findOne(id: string): Promise<ProductVariant> {
        const variant = await this.productVariantModel.findByPk(id, {
            include: [
                { model: ProductImage },
                { model: Product },
                {
                    model: VariantAttributeValue,
                    include: ['attribute', 'attributeOption']
                }
            ]
        });

        if (!variant) {
            throw new NotFoundException(
                `Product variant with ID ${id} not found`
            );
        }

        return variant;
    }

    async update(
        id: string,
        updateProductVariantDto: UpdateProductVariantDto
    ): Promise<ProductVariant> {
        const variant = await this.findOne(id);
        await variant.update(updateProductVariantDto);
        return this.findOne(id);
    }

    async remove(id: string): Promise<void> {
        const variant = await this.findOne(id);
        await variant.destroy();
    }
}
