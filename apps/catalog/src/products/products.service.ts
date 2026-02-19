import {
    Injectable,
    NotFoundException,
    BadRequestException,
    Inject
} from '@nestjs/common';
import {
    FindOptions,
    IncrementDecrementOptionsWithBy,
    InstanceDestroyOptions,
    InstanceRestoreOptions,
    InstanceUpdateOptions,
    Model,
    Op,
    SaveOptions,
    SetOptions
} from 'sequelize';
import { Product } from '../models/product.model';
import { ProductVariant } from '../models/product-variant.model';
import { ProductImage } from '../models/product-image.model';
import { ProductCategory } from '../models/product-category.model';
import { Category } from '../models/category.model';
import { VariantAttributeValue } from '../models/variant-attribute-value.model';
import { Attribute } from '../models/attribute.model';
import { AttributeGroup } from '../models/attribute-group.model';
import { AttributeOption } from '../models/attribute-option.model';
import type { CreateProductDto } from './dto/create-product.dto';
import { v4 as uuidv4 } from 'uuid';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { ProductSlot } from '../models/product-slot.model';

@Injectable()
export class ProductsService {
    constructor(
        @InjectModel(Product)
        private productModel: typeof Product,
        @InjectModel(Category)
        private category: typeof Category,
        @InjectModel(ProductVariant)
        private productVariantModel: typeof ProductVariant,
        @InjectModel(ProductImage)
        private productImageModel: typeof ProductImage,
        @InjectModel(ProductCategory)
        private productCategoryModel: typeof ProductCategory,
        @InjectModel(VariantAttributeValue)
        private variantAttributeValueModel: typeof VariantAttributeValue,
        @InjectModel(ProductSlot)
        private productSlotModel: typeof ProductSlot,
        @Inject('INVENTORY_SERVICE')
        private inventoryClient: ClientProxy,
        @Inject('KNOWLEDGE_BASE_SERVICE')
        private knowledgeBaseClient: ClientProxy,
        @Inject('PROJECT_SERVICE')
        private projectClient: ClientProxy,
        @Inject('ADMIN_SERVICE')
        private adminClient: ClientProxy
    ) { }

    async getAllProducts(projectId: string, userId: string) {
        try {
            console.log('peter');

            if (!projectId) {
                throw new NotFoundException('projectId was not found');
            }
            // validate project
            let project = await firstValueFrom(
                this.projectClient.send('project.getById', {
                    id: projectId,
                    userId: userId
                })
            );

            if (!project) {
                throw new NotFoundException('Project was not found');
            }

            const products = await this.productModel.findAll({
                where: { projectId },
                include: [
                    {
                        model: Category,
                        through: { attributes: [] },
                        required: false
                    },
                    {
                        model: ProductVariant,
                        include: [
                            {
                                model: VariantAttributeValue,
                                include: [Attribute, AttributeOption]
                            },
                            ProductImage
                        ]
                    }
                ]
            });

            return products;
        } catch (error) {
            console.log(error);

            throw error;
        }
    }

    async findAll(
        projectId: string,
        userId: string,
        query: {
            page?: number;
            limit?: number;
            category?: string;
            search?: string;
            status?: string;
        }
    ) {
        try {
            const { page = 1, limit = 10, category, search, status } = query;
            const offset = (page - 1) * limit;

            const where: any = { projectId, userId };

            // validate project
            let project = await firstValueFrom(
                this.projectClient.send('project.getById', {
                    id: projectId,
                    userId
                })
            );

            if (search != undefined) {
                where[Op.or] = [
                    { name: { [Op.iLike]: `%${search}%` } },
                    { productCode: { [Op.iLike]: `%${search}%` } },
                    { description: { [Op.iLike]: `%${search}%` } }
                ];
            }

            if (status != undefined) {
                where.status = status;
            }

            // Build base query conditions
            const baseWhere: any = { ...where };
            const categoryInclude =
                category != undefined
                    ? {
                        model: Category,
                        through: { attributes: [] },
                        required: true,
                        where: { id: category }
                    }
                    : {
                        model: Category,
                        through: { attributes: [] },
                        required: false
                    };

            // COUNT query - simpler, without limit/offset
            const count = await this.productModel.count({
                where: baseWhere,
                include: [categoryInclude],
                distinct: true,
                col: 'id' // Count distinct product IDs
            });

            // FIND query - with all includes and pagination
            const rows = await this.productModel.findAll({
                where: baseWhere,
                limit: Number.parseInt(limit.toString()),
                offset: Number.parseInt(offset.toString()),
                include: [
                    {
                        model: ProductImage,
                        where: { isPrimary: true },
                        required: false,
                        limit: 1
                    },
                    {
                        model: ProductVariant,
                        include: [
                            {
                                model: VariantAttributeValue,
                                include: [Attribute, AttributeOption]
                            },
                            ProductImage
                        ]
                    },
                    categoryInclude
                ],
                order: [['createdAt', 'DESC']]
            });

            return {
                data: rows,
                meta: {
                    total: count,
                    page: Number.parseInt(page.toString()),
                    count: Number.parseInt(limit.toString()),
                    totalPages: Math.ceil(count / limit)
                }
            };
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async findOne(id: string): Promise<Product> {
        console.log('finding');

        const where =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
                id
            )
                ? { id }
                : { slug: id };

        const product = await this.productModel.findOne({
            where,
            include: [
                {
                    model: ProductImage,
                    order: [
                        ['isPrimary', 'DESC'],
                        ['sortOrder', 'ASC']
                    ]
                },
                {
                    model: ProductVariant,
                    include: [
                        {
                            model: VariantAttributeValue,
                            include: [Attribute, AttributeOption]
                        }
                    ]
                },
                {
                    model: Category,
                    through: {
                        // Exclude junction table attributes if not needed
                    }
                },
                {
                    model: ProductSlot,

                }
            ]
        });

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        return product;
    }

    async create(userId: string, createProductDto: any): Promise<Product> {
        try {
            console.log('create product dto');
            console.log(createProductDto);

            if (!createProductDto.name) {
                throw new BadRequestException('Product name is required');
            }

            const slug = createProductDto.name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-');

            // Check if productCode already exists
            const existingProduct = await this.productModel.findOne({
                where: { productCode: createProductDto.productCode }
            });

            if (existingProduct) {
                throw new BadRequestException('Product code already exists');
            }

            // Create the product
            const newProduct = await this.productModel.create({
                userId,
                projectId: createProductDto.projectId,
                productCode: createProductDto.productCode,
                name: createProductDto.name,
                slug,
                description: createProductDto.description ?? '',
                shortDescription: createProductDto.shortDescription ?? '',
                brand: createProductDto.brand ?? '',
                basePrice: createProductDto.basePrice,
                discountPrice: createProductDto.discountPrice ?? 0,
                weight: createProductDto.weight ?? 0,
                weightUnit: createProductDto.weightUnit || 'kg',
                dimensions: createProductDto.dimensions || null,
                productType: createProductDto.productType || 'physical',
                status: createProductDto.status || 'Available',
                seoTitle: createProductDto.seoTitle ?? '',
                metaDescription: createProductDto.metaDescription ?? '',
                isBookable: createProductDto.isBookable || false,
                slotDuration: createProductDto.slotDuration || null,
                waitingTime: createProductDto.waitingTime || null,
                restrictToWorkingHours: createProductDto.restrictToWorkingHours || false,
                bookingType: createProductDto.bookingType || null,
                leadTimeMinutes: createProductDto.leadTimeMinutes || null,
                maxAdvanceDays: createProductDto.maxAdvanceDays || null,
                capacity: createProductDto.capacity || null,
                bufferBeforeMinutes: createProductDto.bufferBeforeMinutes || null,
                bufferAfterMinutes: createProductDto.bufferAfterMinutes || null,
                cancellationPolicy: createProductDto.cancellationPolicy || null,
                locationType: createProductDto.locationType || null,
                timezone: createProductDto.timezone || null,
                requiresDeposit: createProductDto.requiresDeposit || false,
                downloadLimit: createProductDto.downloadLimit || 0
            } as any);

            // Handle categories if provided
            if (
                createProductDto.categories &&
                createProductDto.categories.length > 0
            ) {
                // Remove duplicates using Set
                const uniqueCategories = [
                    ...new Set(createProductDto.categories)
                ];

                const productCategories = uniqueCategories.map(
                    (categoryId: any) => ({
                        productId: newProduct.id,
                        categoryId,
                        isPrimary:
                            createProductDto.categories![0] === categoryId
                    })
                );

                console.log('productCategories', productCategories);

                await this.productCategoryModel.bulkCreate(productCategories);
            }

            // Handle product variants if provided
            if (
                createProductDto.variants &&
                createProductDto.variants.length > 0
            ) {
                for (const variant of createProductDto.variants) {
                    const variantId = uuidv4();

                    const createdVariant =
                        await this.productVariantModel.create({
                            id: variant.id,
                            productId: newProduct.id,
                            sku: variant.sku,
                            name: variant.name,
                            priceAdjustment: variant.priceAdjustment || 0,
                            lowStockThreshold: variant.lowStockThreshold || 5,
                            weightAdjustment: variant.weightAdjustment || 0,
                            isDefault: variant.isDefault || false,
                            imageUrl: variant.imageUrl ?? '',
                            status: variant.status || 'active'
                        } as any);

                    // Handle variant attribute values if provided
                    if (variant.attributes && variant.attributes.length > 0) {
                        await this.processVariantAttributes(
                            createdVariant.id,
                            variant.attributes
                        );
                    }

                    // Create low stock alert for this variant
                    try {
                        const alertPayload = {
                            projectId: createProductDto.projectId,
                            data: {
                                variant_id: createdVariant.id,
                                threshold: variant.lowStockThreshold || 5,
                                active: true,
                                notification_email: 'pwambua25@gmail.com' // Default notification email
                            },
                            userId
                        };

                        await firstValueFrom(
                            this.inventoryClient.send(
                                'crm.inventory.createAlert',
                                alertPayload
                            )
                        );
                    } catch (error) {
                        console.error(
                            `Failed to create low stock alert for variant ${createdVariant.id}:`,
                            error
                        );
                        // Don't fail the entire product creation if alert creation fails
                    }
                }
            } else {
                // Create a default variant if none provided
                const defaultVariant = await this.productVariantModel.create({
                    productId: newProduct.id,
                    sku: createProductDto.productCode,
                    name: 'Default',
                    priceAdjustment: 0,
                    lowStockThreshold: 5,
                    weightAdjustment: 0,
                    isDefault: true,
                    status: 'active'
                } as any);

                // Create low stock alert for default variant
                try {
                    const alertPayload = {
                        projectId: createProductDto.projectId,
                        data: {
                            variant_id: defaultVariant.id,
                            threshold: 5,
                            active: true,
                            notification_email: 'pwambua25@gmail.com' // Default notification email
                        },
                        userId
                    };

                    await firstValueFrom(
                        this.inventoryClient.send(
                            'crm.inventory.createAlert',
                            alertPayload
                        )
                    );
                } catch (error) {
                    console.error(
                        `Failed to create low stock alert for default variant ${defaultVariant.id}:`,
                        error
                    );
                    // Don't fail the entire product creation if alert creation fails
                }
            }

            // Handle product images if provided
            if (createProductDto.images && createProductDto.images.length > 0) {
                const productImages = createProductDto.images.map(
                    (image, index) => ({
                        id: uuidv4(),
                        productId: newProduct.id,
                        variantId: image.variantId || null,
                        imageUrl: image.imageUrl,
                        altText: image.altText || createProductDto.name,
                        sortOrder: index,
                        isPrimary: index === 0
                    })
                );

                await this.productImageModel.bulkCreate(productImages);
            }



            // Generate slots if bookable
            if (newProduct.isBookable) {
                let slots = await this.generateSlots(newProduct, userId, createProductDto.projectId);
                // console.log('slots', JSON.stringify(slots, null, 2));
            }

            // Trigger product embedding
            this.triggerProductEmbedding(
                newProduct.id,
                userId,
                createProductDto.projectId,
                'create'
            );

            // Fetch the complete product with all relations
            return this.findOne(newProduct.id);
        } catch (error) {
            console.log('product create==', error);
            console.log('product create stack==', error.stack);
            throw new BadRequestException('errror occurred');
        }
    }

    async update(
        id: string,
        updateProductDto: any,
        userId: string
    ): Promise<Product> {
        const {
            productCode,
            name,
            description,
            shortDescription,
            brand,
            basePrice,
            discountPrice,
            weight,
            weightUnit,
            dimensions,
            productType,
            status,
            seoTitle,
            metaDescription,
            categories,
            variants,
            images
        } = updateProductDto;

        const product = await this.productModel.findByPk(id);

        // console.log('images', images);
        // console.log('variants', variants);

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        // Check if updated productCode already exists (if it's changed)
        if (
            updateProductDto.productCode &&
            updateProductDto.productCode !== product.productCode
        ) {
            const existingProduct = await this.productModel.findOne({
                where: { productCode: updateProductDto.productCode }
            });

            if (existingProduct && existingProduct.id !== id) {
                throw new BadRequestException('Product code already exists');
            }
        }

        // Generate a new slug if name has changed
        let slug = product.slug;
        if (updateProductDto.name && updateProductDto.name !== product.name) {
            slug = updateProductDto.name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-');
        }

        // Update the product
        await product.update({
            productCode: updateProductDto.productCode || product.productCode,
            name: updateProductDto.name || product.name,
            slug,
            description:
                updateProductDto.description !== undefined
                    ? updateProductDto.description
                    : product.description,
            shortDescription:
                updateProductDto.shortDescription !== undefined
                    ? updateProductDto.shortDescription
                    : product.shortDescription,
            brand:
                updateProductDto.brand !== undefined
                    ? updateProductDto.brand
                    : product.brand,
            basePrice:
                updateProductDto.basePrice !== undefined
                    ? updateProductDto.basePrice
                    : product.basePrice,
            discountPrice:
                updateProductDto.discountPrice !== undefined
                    ? updateProductDto.discountPrice
                    : product.discountPrice,
            weight:
                updateProductDto.weight !== undefined
                    ? updateProductDto.weight
                    : product.weight,
            weightUnit: updateProductDto.weightUnit || product.weightUnit,
            dimensions:
                updateProductDto.dimensions !== undefined
                    ? updateProductDto.dimensions
                    : product.dimensions,
            productType: updateProductDto.productType || product.productType,
            status: updateProductDto.status || product.status,
            seoTitle:
                updateProductDto.seoTitle !== undefined
                    ? updateProductDto.seoTitle
                    : product.seoTitle,
            metaDescription:
                updateProductDto.metaDescription !== undefined
                    ? updateProductDto.metaDescription
                    : product.metaDescription,
            isBookable:
                updateProductDto.isBookable !== undefined
                    ? updateProductDto.isBookable
                    : product.isBookable,
            slotDuration:
                updateProductDto.slotDuration !== undefined
                    ? updateProductDto.slotDuration
                    : product.slotDuration,
            waitingTime:
                updateProductDto.waitingTime !== undefined
                    ? updateProductDto.waitingTime
                    : product.waitingTime,
            restrictToWorkingHours:
                updateProductDto.restrictToWorkingHours !== undefined
                    ? updateProductDto.restrictToWorkingHours
                    : product.restrictToWorkingHours,
            bookingType:
                updateProductDto.bookingType !== undefined
                    ? updateProductDto.bookingType
                    : product.bookingType,
            leadTimeMinutes:
                updateProductDto.leadTimeMinutes !== undefined
                    ? updateProductDto.leadTimeMinutes
                    : product.leadTimeMinutes,
            maxAdvanceDays:
                updateProductDto.maxAdvanceDays !== undefined
                    ? updateProductDto.maxAdvanceDays
                    : product.maxAdvanceDays,
            capacity:
                updateProductDto.capacity !== undefined
                    ? updateProductDto.capacity
                    : product.capacity,
            bufferBeforeMinutes:
                updateProductDto.bufferBeforeMinutes !== undefined
                    ? updateProductDto.bufferBeforeMinutes
                    : product.bufferBeforeMinutes,
            bufferAfterMinutes:
                updateProductDto.bufferAfterMinutes !== undefined
                    ? updateProductDto.bufferAfterMinutes
                    : product.bufferAfterMinutes,
            cancellationPolicy:
                updateProductDto.cancellationPolicy !== undefined
                    ? updateProductDto.cancellationPolicy
                    : product.cancellationPolicy,
            locationType:
                updateProductDto.locationType !== undefined
                    ? updateProductDto.locationType
                    : product.locationType,
            timezone:
                updateProductDto.timezone !== undefined
                    ? updateProductDto.timezone
                    : product.timezone,
            requiresDeposit:
                updateProductDto.requiresDeposit !== undefined
                    ? updateProductDto.requiresDeposit
                    : product.requiresDeposit,
            downloadLimit:
                updateProductDto.downloadLimit !== undefined
                    ? updateProductDto.downloadLimit
                    : product.downloadLimit
        });

        // Handle categories if provided
        if (
            updateProductDto.categories &&
            Array.isArray(updateProductDto.categories)
        ) {
            await this.productCategoryModel.destroy({
                where: { productId: id }
            });

            if (updateProductDto.categories.length > 0) {
                const productCategories = updateProductDto.categories.map(
                    (categoryId) => ({
                        id: uuidv4(),
                        productId: id,
                        categoryId,
                        isPrimary: updateProductDto.categories[0] === categoryId
                    })
                );

                await this.productCategoryModel.bulkCreate(productCategories);
            }
        }

        // Handle product variants if provided
        if (variants && Array.isArray(variants)) {
            // Get existing variant IDs
            const existingVariants = await this.productVariantModel.findAll({
                where: { productId: id },
                attributes: ['id']
            });

            const existingVariantIds = existingVariants.map((v) => v.id);
            const updatedVariantIds = variants
                .filter((v) => v.id)
                .map((v) => v.id);

            // Find variants to delete (not in the updated list)
            const variantsToDelete = existingVariantIds.filter(
                (id) => !updatedVariantIds.includes(id)
            );

            if (variantsToDelete.length > 0) {
                // Delete attribute values for variants being deleted
                await VariantAttributeValue.destroy({
                    where: { variantId: { [Op.in]: variantsToDelete } }
                });

                // Delete the variants
                await ProductVariant.destroy({
                    where: { id: { [Op.in]: variantsToDelete } }
                });

                // Delete low stock alerts for deleted variants
                try {
                    for (const variantId of variantsToDelete) {
                        await firstValueFrom(
                            this.inventoryClient.send(
                                'crm.inventory.deleteAlert',
                                {
                                    variantId,
                                    projectId: product.projectId
                                }
                            )
                        );
                    }
                } catch (error) {
                    console.error('Failed to delete low stock alerts:', error);
                }
            }

            // Update or create variants
            for (const variant of variants) {
                let variantExists = existingVariantIds.find(
                    (id) => id == variant.id
                );
                console.log(variantExists);

                if (variantExists) {
                    // Update existing variant
                    await ProductVariant.update(
                        {
                            sku: variant.sku,
                            name: variant.name,
                            priceAdjustment: variant.priceAdjustment || 0,
                            lowStockThreshold: variant.lowStockThreshold || 5,
                            weightAdjustment: variant.weightAdjustment || 0,
                            isDefault: variant.isDefault || false,
                            imageUrl: variant.imageUrl,
                            status: variant.status || 'active'
                        },
                        {
                            where: { id: variant.id, productId: id }
                        }
                    );

                    // Update low stock alert for existing variant
                    try {
                        await firstValueFrom(
                            this.inventoryClient.send(
                                'crm.inventory.updateAlert',
                                {
                                    projectId: product.projectId,
                                    variantId: variant.id,
                                    userId,
                                    data: {
                                        threshold:
                                            variant.lowStockThreshold || 5,
                                        variant_id: variant.id,
                                        active: true
                                    }
                                }
                            )
                        );
                    } catch (error) {
                        console.error(
                            `Failed to update low stock alert for variant ${variant.id}:`,
                            error
                        );
                    }

                    // Handle variant attributes if provided
                    if (
                        variant.attributes &&
                        Array.isArray(variant.attributes)
                    ) {
                        // Remove existing attribute values
                        await VariantAttributeValue.destroy({
                            where: { variantId: variant.id }
                        });

                        // Process and create new attributes
                        await this.processVariantAttributes(
                            variant.id,
                            variant.attributes
                        );
                    }
                } else {
                    // Create new variant

                    const variantId = uuidv4();
                    const createdVariant =
                        await this.productVariantModel.create({
                            id: variant.id,
                            productId: id,
                            sku: variant.sku,
                            name: variant.name,
                            priceAdjustment: variant.priceAdjustment || 0,
                            lowStockThreshold: variant.lowStockThreshold || 5,
                            weightAdjustment: variant.weightAdjustment || 0,
                            isDefault: variant.isDefault || false,
                            imageUrl: variant.imageUrl || '',
                            status: variant.status || 'active'
                        } as any);

                    // Create low stock alert for new variant
                    try {
                        const alertPayload = {
                            projectId: product.projectId,
                            data: {
                                variant_id: createdVariant.id,
                                threshold: variant.lowStockThreshold || 5,
                                active: true,
                                notification_email: 'pwambua25@gmail.com'
                            },
                            userId: product.userId
                        };

                        await firstValueFrom(
                            this.inventoryClient.send(
                                'crm.inventory.createAlert',
                                alertPayload
                            )
                        );
                    } catch (error) {
                        console.error(
                            `Failed to create low stock alert for variant ${createdVariant.id}:`,
                            error
                        );
                    }

                    // Handle variant attribute values if provided
                    if (
                        variant.attributes &&
                        Array.isArray(variant.attributes) &&
                        variant.attributes.length > 0
                    ) {
                        await this.processVariantAttributes(
                            createdVariant.id,
                            variant.attributes
                        );
                    }
                }
            }
        }

        // Handle product images if provided
        if (images && Array.isArray(images)) {
            // Get existing image IDs
            const existingImages = await this.productImageModel.findAll({
                where: { productId: id },
                attributes: ['id']
            });

            const existingImageIds = existingImages.map((img) => img.id);
            const updatedImageIds = images
                .filter((img) => img.id)
                .map((img) => img.id);

            // Find images to delete (not in the updated list)
            const imagesToDelete = existingImageIds.filter(
                (id) => !updatedImageIds.includes(id)
            );

            if (imagesToDelete.length > 0) {
                await this.productImageModel.destroy({
                    where: { id: { [Op.in]: imagesToDelete } }
                });
            }

            // Update existing images and create new ones
            for (const [index, image] of images.entries()) {
                let imageExists = existingImageIds.find((id) => id == image.id);

                if (image.id) {
                    // Update existing image
                    await this.productImageModel.update(
                        {
                            variantId: image.variantId || null,
                            imageUrl: image.imageUrl,
                            altText: image.altText,
                            sortOrder: index,
                            isPrimary: image.isPrimary || index === 0
                        },
                        {
                            where: { id: image.id }
                        }
                    );
                } else {
                    // Create new image
                    await this.productImageModel.create({
                        id: uuidv4(),
                        productId: product.id,
                        variantId: image.variantId || null,
                        imageUrl: image.imageUrl,
                        altText: image.altText || product.name,
                        sortOrder: index,
                        isPrimary: image.isPrimary || index === 0
                    });
                }
            }
        }

        // Regenerate slots if bookable
        if (product.isBookable) {
            await this.generateSlots(product, userId, product.projectId);
        }

        // Trigger product re-embedding
        this.triggerProductEmbedding(
            id,
            product.userId,
            product.projectId,
            'update'
        );

        return this.findOne(id);
    }

    async remove(id: string): Promise<any> {
        const product = await this.productModel.findByPk(id);

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        // Delete all related data
        await this.productCategoryModel.destroy({
            where: { productId: id }
        });

        const variants = await this.productVariantModel.findAll({
            where: { productId: id },
            attributes: ['id']
        });

        const variantIds = variants.map((v) => v.id);

        if (variantIds.length > 0) {
            await this.variantAttributeValueModel.destroy({
                where: { variantId: { [Op.in]: variantIds } }
            });

            // Delete low stock alerts for all variants
            try {
                for (const variantId of variantIds) {
                    await firstValueFrom(
                        this.inventoryClient.send('crm.inventory.deleteAlert', {
                            variantId,
                            projectId: product.projectId
                        })
                    );
                }
            } catch (error) {
                console.error(
                    'Failed to delete low stock alerts during product removal:',
                    error
                );
            }
        }

        await this.productVariantModel.destroy({
            where: { productId: id }
        });

        await this.productImageModel.destroy({
            where: { productId: id }
        });

        // Delete product slots
        await this.productSlotModel.destroy({
            where: { productId: id }
        });

        // Trigger product embedding removal before destroying the product
        this.triggerProductEmbedding(
            id,
            product.userId,
            product.projectId,
            'delete'
        );

        await product.destroy();

        return { succes: true }
    }

    private async triggerProductEmbedding(
        productId: string,
        userId: string,
        projectId: string,
        operation: 'create' | 'update' | 'delete'
    ) {
        try {
            if (operation === 'delete') {
                await this.removeProductEmbedding(productId);
                return;
            }

            const productData = await this.findOne(productId);

            // console.log('productData', JSON.stringify(productData, null, 2));

            // REMOVE THESE LINES - they reference non-existent columns
            // await this.productModel.update(
            //   {
            //     embeddingStatus: 'pending',
            //     embeddingVersion: (productData.embeddingVersion || 0) + 1
            //   },
            //   { where: { id: productId } }
            // );

            const embeddingPayload = {
                productData: productData.toJSON(),
                userId,
                projectId,
                operation
            };

            if (operation === 'update') {
                await firstValueFrom(
                    this.knowledgeBaseClient.send(
                        'knowledgeBase.embed-product.re-embed',
                        embeddingPayload
                    )
                );
            } else {
                await firstValueFrom(
                    this.knowledgeBaseClient.send(
                        'knowledgeBase.embed-product',
                        embeddingPayload
                    )
                );
            }

            // REMOVE THESE LINES - they reference non-existent columns
            // await this.productModel.update(
            //   {
            //     embeddingStatus: 'embedded',
            //     lastEmbeddedAt: new Date()
            //   },
            //   { where: { id: productId } }
            // );

            console.log(
                `Product ${operation} embedding triggered successfully for product: ${productId}`
            );
        } catch (error) {
            console.error(
                `Error triggering product ${operation} embedding for ${productId}:`,
                error
            );

            // REMOVE THIS LINE - references non-existent column
            // await this.productModel.update(
            //   { embeddingStatus: 'failed' },
            //   { where: { id: productId } }
            // );
        }
    }
    private async removeProductEmbedding(productId: string) {
        try {
            let product = await this.productModel.findByPk(productId);

            if (!product) {
                throw new NotFoundException('Product not found');
            }
            // Use TCP microservice communication
            await firstValueFrom(
                this.knowledgeBaseClient.send(
                    'knowledgeBase.remove-product-embedding',
                    { productId, userId: product.userId }
                )
            );

            console.log(
                `Product embedding removal triggered successfully for product: ${productId}`
            );
        } catch (error) {
            console.error(
                `Error triggering product embedding removal for ${productId}:`,
                error
            );
        }
    }

    async getProductsForEmbedding(
        userId: string,
        projectId: string,
        status: 'pending' | 'failed' = 'pending'
    ) {
        try {
            const products = await this.productModel.findAll({
                where: {
                    userId,
                    projectId
                    // REMOVE THIS LINE - references non-existent column
                    // embeddingStatus: status
                },
                include: [
                    {
                        model: ProductVariant,
                        include: [
                            {
                                model: VariantAttributeValue,
                                include: [
                                    {
                                        model: Attribute,
                                        include: [AttributeGroup]
                                    },
                                    AttributeOption
                                ]
                            },
                            ProductImage
                        ]
                    },
                    {
                        model: ProductImage,
                        where: { isPrimary: true },
                        required: false
                    },
                    {
                        model: Category,
                        through: {}
                    }
                ]
            });

            return products;
        } catch (error) {
            console.error('Error fetching products for embedding:', error);
            throw error;
        }
    }

    async bulkEmbedProducts(userId: string, projectId: string) {
        try {
            const products = await this.getProductsForEmbedding(
                userId,
                projectId
            );

            if (products.length === 0) {
                return 'No products found for embedding';
            }

            const embeddingPayload = {
                products: products.map((p) => p.toJSON()),
                userId,
                projectId
            };

            await firstValueFrom(
                this.knowledgeBaseClient.send(
                    'knowledgeBase.embed-products.batch',
                    embeddingPayload
                )
            );

            // REMOVE THESE LINES - they reference non-existent columns
            // await this.productModel.update(
            //   {
            //     embeddingStatus: 'embedded',
            //     lastEmbeddedAt: new Date()
            //   },
            //   {
            //     where: {
            //       id: { [Op.in]: products.map(p => p.id) }
            //     }
            //   }
            // );

            console.log(
                `Bulk embedding triggered successfully for ${products.length} products`
            );
            return `Bulk embedding completed for ${products.length} products`;
        } catch (error) {
            console.error('Error in bulk product embedding:', error);
            throw error;
        }
    }

    ///new for woocommerce
    // Update your findProductsByIds method in catalog service:
    // Update your findProductsByIds method in catalog service:
    async findProductsByIds(productIds: string[]): Promise<any[]> {
        console.log(
            `ProductsService: Finding products by IDs: ${JSON.stringify(productIds)}`
        );

        if (!productIds || !Array.isArray(productIds)) {
            console.log('Invalid productIds array provided');
            return [];
        }

        try {
            return await this.findProductsWithFallback(productIds);
        } catch (error) {
            console.log(
                `ProductsService: Error finding products by IDs: ${error.message}`,
                error
            );
            return [];
        }
    }

    private async findProductsWithFallback(
        productIds: string[]
    ): Promise<any[]> {
        const potentiallyMissingColumns = {
            Product: [
                'lastSyncAt',
                'embeddingStatus',
                'lastEmbeddedAt',
                'embeddingVersion',
                'isBookable',
                'slotDuration',
                'waitingTime',
                'restrictToWorkingHours',
                'downloadLimit',
                'bookingType',
                'leadTimeMinutes',
                'maxAdvanceDays',
                'capacity',
                'bufferBeforeMinutes',
                'bufferAfterMinutes',
                'cancellationPolicy',
                'locationType',
                'timezone',
                'requiresDeposit'
            ],
            ProductVariant: []
        };

        // Explicitly type excludedColumns
        let excludedColumns: { Product: string[]; ProductVariant: string[] } = {
            Product: [],
            ProductVariant: []
        };

        try {
            const products = await this.queryProducts(
                productIds,
                excludedColumns
            );
            return this.processProducts(products);
        } catch (error) {
            if (error.message.includes('does not exist')) {
                const missingColumnInfo = this.extractMissingColumnInfo(
                    error.message
                );
                if (missingColumnInfo) {
                    const { table, column } = missingColumnInfo;
                    console.log(
                        `Column ${table}.${column} doesn't exist, excluding it`
                    );

                    if (excludedColumns[table]) {
                        excludedColumns[table].push(column);
                    }

                    try {
                        const products: any = await this.queryProducts(
                            productIds,
                            excludedColumns
                        );
                        const defaultValues: any = {
                            [`${table}.${column}`]: this.getDefaultValue(column)
                        };
                        return this.processProducts(products, defaultValues);
                    } catch (retryError) {
                        console.log(
                            'Multiple column issues, excluding all potentially missing columns'
                        );
                        excludedColumns = {
                            Product: potentiallyMissingColumns.Product,
                            ProductVariant:
                                potentiallyMissingColumns.ProductVariant
                        };

                        const products = await this.queryProducts(
                            productIds,
                            excludedColumns
                        );
                        const allDefaultValues = this.getAllDefaultValues(
                            potentiallyMissingColumns
                        );
                        return this.processProducts(products, allDefaultValues);
                    }
                }
            }
            throw error;
        }
    }

    private async queryProducts(
        productIds: string[],
        excludeColumns: Record<string, string[]>
    ) {
        // Build include configuration with excluded attributes
        const variantInclude = {
            model: ProductVariant,
            attributes:
                excludeColumns.ProductVariant?.length > 0
                    ? { exclude: excludeColumns.ProductVariant }
                    : undefined,
            include: [
                {
                    model: VariantAttributeValue,
                    include: [
                        {
                            model: Attribute,
                            include: [AttributeGroup]
                        },
                        AttributeOption
                    ]
                },
                ProductImage
            ]
        };

        // Remove undefined attributes property if no columns to exclude
        if (!variantInclude.attributes) {
            delete variantInclude.attributes;
        }

        return await this.productModel.findAll({
            where: {
                id: { [Op.in]: productIds }
            },
            attributes:
                excludeColumns.Product?.length > 0
                    ? { exclude: excludeColumns.Product }
                    : undefined,
            include: [
                variantInclude,
                {
                    model: Category,
                    through: {}
                }
            ]
        });
    }

    private processProducts(
        products: any[],
        defaultValues: Record<string, any> = {}
    ): any[] {
        console.log(`ProductsService: Found ${products.length} products`);

        const jsonProducts = products.map((p) => {
            const productJson = p.toJSON();

            // Add default values for missing columns
            Object.entries(defaultValues).forEach(([key, value]) => {
                if (key.includes('.')) {
                    const [tableName, columnName] = key.split('.');
                    if (
                        tableName === 'ProductVariant' &&
                        productJson.ProductVariants
                    ) {
                        productJson.ProductVariants.forEach((variant) => {
                            if (variant[columnName] === undefined) {
                                variant[columnName] = value;
                            }
                        });
                    }
                } else {
                    if (productJson[key] === undefined) {
                        productJson[key] = value;
                    }
                }
            });

            return productJson;
        });

        console.log(
            `ProductsService: Serialized products:`,
            JSON.stringify(jsonProducts, null, 2)
        );
        return jsonProducts;
    }

    private extractMissingColumnInfo(
        errorMessage: string
    ): { table: string; column: string } | null {
        // Handle both "column ProductVariants.stockQuantity does not exist" and "column Product.stockQuantity does not exist"
        const match = errorMessage.match(
            /column (?:(\w+)\.)?(\w+) does not exist/i
        );
        if (match) {
            const table = match[1] || 'Product'; // Default to Product if no table specified
            const column = match[2];
            return { table, column };
        }
        return null;
    }

    private getDefaultValue(columnName: string): any {
        const defaults = {
            stockQuantity: 0,
            lastSyncAt: null,
            embeddingStatus: 'pending',
            lastEmbeddedAt: null,
            embeddingVersion: 1,
            seoTitle: null,
            metaDescription: null,
            isBookable: false,
            slotDuration: null,
            waitingTime: null,
            restrictToWorkingHours: false,
            bookingType: null,
            leadTimeMinutes: null,
            maxAdvanceDays: null,
            capacity: null,
            bufferBeforeMinutes: null,
            bufferAfterMinutes: null,
            cancellationPolicy: null,
            locationType: null,
            timezone: null,
            requiresDeposit: false,
            downloadLimit: 0
        };

        return defaults[columnName] || null;
    }

    private getAllDefaultValues(
        potentiallyMissingColumns: Record<string, string[]>
    ): Record<string, any> {
        const allDefaults = {};

        Object.entries(potentiallyMissingColumns).forEach(
            ([table, columns]) => {
                columns.forEach((column) => {
                    const key =
                        table === 'Product' ? column : `${table}.${column}`;
                    allDefaults[key] = this.getDefaultValue(column);
                });
            }
        );

        return allDefaults;
    }

    async updateProductWooCommerceData(
        productId: string,
        woocommerceId: string,
        sku: string,
        lastSyncAt?: Date
    ): Promise<{ success: boolean }> {
        try {
            const product = await this.productModel.findByPk(productId);
            if (!product) {
                throw new NotFoundException(
                    `Product with ID ${productId} not found`
                );
            }

            // Update product with WooCommerce data
            await product.update({
                // You may need to add woocommerceId field to your Product model
                // woocommerceId: woocommerceId,
                // Update SKU if provided and different
                ...(sku && sku !== product.productCode && { productCode: sku })
                // Update last sync timestamp
                // lastSyncAt: lastSyncAt || new Date(),
            });

            console.log(
                `Successfully updated product ${productId} with WooCommerce data`
            );
            return { success: true };
        } catch (error) {
            console.error(
                `Failed to update product ${productId} with WooCommerce data:`,
                error
            );
            throw error;
        }
    }

    async findProductBySku(userId: string, sku: string) {
        try {
            console.log(`Finding product by SKU: ${sku} for user: ${userId}`);

            // Search for product by SKU (productCode)
            const product = await this.productModel.findOne({
                where: {
                    productCode: sku,
                    userId: userId
                },
                include: [
                    {
                        model: ProductVariant,
                        include: [
                            {
                                model: VariantAttributeValue,
                                include: [
                                    {
                                        model: Attribute,
                                        include: [AttributeGroup]
                                    },
                                    AttributeOption
                                ]
                            },
                            ProductImage
                        ]
                    },
                    {
                        model: ProductImage,
                        where: { isPrimary: true },
                        required: false
                    },
                    {
                        model: Category,
                        through: {}
                    }
                ]
            });

            if (product) {
                console.log(
                    `Found product by SKU: ${sku} - Product ID: ${product.id}`
                );

                // Return product data in a format expected by WooCommerce integration
                return {
                    id: product.id, // Return WooCommerce ID if available, otherwise local ID
                    localId: product.id,
                    name: product.name,
                    sku: product.productCode,
                    price: product.basePrice,
                    description: product.description,
                    status: product.status,
                    // Include full product data for complete sync
                    productData: product.toJSON()
                };
            } else {
                console.log(
                    `No product found with SKU: ${sku} for user: ${userId}`
                );
                return null;
            }
        } catch (error) {
            console.error(
                `Error finding product by SKU ${sku} for user ${userId}:`,
                error
            );
            throw new Error(`Failed to find product by SKU: ${error.message}`);
        }
    }

    /**
     * Process variant attributes to handle both single values and multiselect arrays.
     * For multiselect attributes (array of IDs), creates multiple VariantAttributeValue records.
     * For single-value attributes, creates a single VariantAttributeValue record.
     */
    private async processVariantAttributes(
        variantId: string,
        attributes: any[]
    ): Promise<void> {
        if (!attributes || attributes.length === 0) return;

        const variantAttributeRecords: any[] = [];

        for (const attr of attributes) {
            const baseAttributeValue = {
                variantId,
                attributeId: attr.attributeId,
                textValue: attr.textValue || null,
                numberValue: attr.numberValue || null,
                booleanValue:
                    attr.booleanValue === true
                        ? true
                        : attr.booleanValue === false
                            ? false
                            : null,
                dateValue: attr.dateValue || null
            };

            // Check if attributeOptionId is an array (multiselect) or single value
            if (
                Array.isArray(attr.attributeOptionId) &&
                attr.attributeOptionId.length > 0
            ) {
                // For multiselect: create a record for each selected option
                for (const optionId of attr.attributeOptionId) {
                    if (optionId && optionId.trim() !== '') {
                        variantAttributeRecords.push({
                            id: uuidv4(),
                            ...baseAttributeValue,
                            attributeOptionId: optionId
                        });
                    }
                }
            } else if (
                attr.attributeOptionId &&
                typeof attr.attributeOptionId === 'string' &&
                attr.attributeOptionId.trim() !== ''
            ) {
                // For single select: create one record
                variantAttributeRecords.push({
                    id: uuidv4(),
                    ...baseAttributeValue,
                    attributeOptionId: attr.attributeOptionId
                });
            } else {
                // For text/number/date attributes without options
                variantAttributeRecords.push({
                    id: uuidv4(),
                    ...baseAttributeValue
                });
            }
        }

        if (variantAttributeRecords.length > 0) {
            await this.variantAttributeValueModel.bulkCreate(
                variantAttributeRecords
            );
        }
    }

    async bookSlot(
        slotId?: string,
        bookedBy: string = 'order',
        productId?: string,
        startDate?: Date,
        endDate?: Date
    ): Promise<boolean> {
        console.log(
            `Attempting to book slot: ${slotId || 'lookup'} by ${bookedBy}`
        );

        let slot: ProductSlot | null = null;

        if (slotId) {
            slot = await this.productSlotModel.findByPk(slotId);
        } else if (productId && startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);

            console.log(
                `Looking up slot for product ${productId} between ${start.toISOString()} and ${end.toISOString()}`
            );

            slot = await this.productSlotModel.findOne({
                where: {
                    productId,
                    startTime: {
                        [Op.gte]: start,
                        [Op.lt]: new Date(start.getTime() + 1000) // Within 1 second tolerance
                    },
                    endTime: {
                        [Op.gte]: end,
                        [Op.lt]: new Date(end.getTime() + 1000)
                    }
                }
            });
        } else {
            throw new BadRequestException(
                'Either slotId or productId, startDate, and endDate must be provided'
            );
        }

        if (!slot) {
            console.error(
                `Slot not found: ${slotId || `${productId} ${startDate} - ${endDate}`}`
            );
            throw new NotFoundException('Slot not found');
        }

        if (slot.isBooked) {
            console.warn(
                `Slot already booked: ${slot.id}. Current status: ${slot.status}, BookedBy: ${slot.bookedBy}`
            );
            throw new BadRequestException('Slot is already booked');
        }

        await slot.update({ isBooked: true, bookedBy, status: 'booked' });
        console.log(`Successfully booked slot: ${slot.id}`);
        return true;
    }

    async checkSlotAvailability(slotId: string): Promise<{ isBooked: boolean }> {
        const slot = await this.productSlotModel.findByPk(slotId);
        if (!slot) {
            throw new NotFoundException('Slot not found');
        }
        return { isBooked: slot.isBooked };
    }

    private async generateSlots(
        product: Product,
        userId: string,
        projectId: string
    ) {
        if (!product.isBookable || !product.slotDuration) return;

        // Delete existing unbooked slots for this product from now onwards
        await this.productSlotModel.destroy({
            where: {
                productId: product.id,
            }
        });

        const maxDays = product.maxAdvanceDays || 30;
        const bufferBefore = product.bufferBeforeMinutes || 0;
        const bufferAfter = product.bufferAfterMinutes || 0;
        const duration = product.slotDuration;
        const NAIROBI_OFFSET = 3 * 60; // UTC+3 in minutes

        let businessHours = null;
        if (product.restrictToWorkingHours) {
            const response = await firstValueFrom(
                this.adminClient.send('projectsettings.getBusinessHours', {
                    userId,
                    projectId
                })
            );
            if (response && response.success) {
                console.log('business hours', response.data);
                businessHours = response.data;
            }
        }

        const slots: any[] = [];
        const now = new Date();
        let currentDate = new Date();

        // If not restricted to working hours, start from midnight in Nairobi timezone
        if (!product.restrictToWorkingHours) {
            // Convert current UTC time to Nairobi time to get the date
            const nairobiTime = new Date(now.getTime() + NAIROBI_OFFSET * 60000);
            const nairobiYear = nairobiTime.getUTCFullYear();
            const nairobiMonth = nairobiTime.getUTCMonth();
            const nairobiDate = nairobiTime.getUTCDate();

            // Set to midnight in Nairobi (which is 21:00 UTC previous day)
            currentDate = new Date(Date.UTC(nairobiYear, nairobiMonth, nairobiDate, 0, 0, 0, 0));
            currentDate.setMinutes(currentDate.getMinutes() - NAIROBI_OFFSET);
        } else {
            // Apply lead time only when restricted to working hours
            if (product.leadTimeMinutes) {
                // currentDate.setMinutes(
                //     currentDate.getMinutes() + product.leadTimeMinutes
                // );
            }
        }

        const endDate = new Date(currentDate);
        endDate.setDate(endDate.getDate() + maxDays);

        // Loop by day
        let iterDate = new Date(currentDate);

        while (iterDate < endDate) {
            const daysMap = [
                'Sunday',    // 0
                'Monday',    // 1
                'Tuesday',   // 2
                'Wednesday', // 3
                'Thursday',  // 4
                'Friday',    // 5
                'Saturday'   // 6
            ];

            // Get day name in Nairobi timezone
            const nairobiTime = new Date(iterDate.getTime() + NAIROBI_OFFSET * 60000);
            const dayName = daysMap[nairobiTime.getUTCDay()];

            console.log('Processing day:', dayName, 'Date:', nairobiTime.toISOString().split('T')[0]);

            // Determine working hours for this day
            let dayStart = new Date(iterDate);
            let dayEnd = new Date(iterDate);
            let isOpen = true;

            if (product.restrictToWorkingHours && businessHours) {
                const dayConfig: any = businessHours[dayName];

                // Check if day is enabled
                if (!dayConfig || !dayConfig.enabled) {
                    console.log(`⏭️  Skipping ${dayName} - not enabled in business hours`);
                    isOpen = false;
                } else {
                    // Day is enabled, set the working hours
                    const [openH, openM] = dayConfig.start.split(':').map(Number);
                    const [closeH, closeM] = dayConfig.end.split(':').map(Number);

                    // Set hours in Nairobi timezone
                    const nairobiIterDate = new Date(iterDate.getTime() + NAIROBI_OFFSET * 60000);
                    const year = nairobiIterDate.getUTCFullYear();
                    const month = nairobiIterDate.getUTCMonth();
                    const date = nairobiIterDate.getUTCDate();

                    dayStart = new Date(Date.UTC(year, month, date, openH, openM, 0, 0));
                    dayStart.setMinutes(dayStart.getMinutes() - NAIROBI_OFFSET);

                    dayEnd = new Date(Date.UTC(year, month, date, closeH, closeM, 0, 0));
                    dayEnd.setMinutes(dayEnd.getMinutes() - NAIROBI_OFFSET);

                    console.log(`✅ ${dayName} is open: ${dayConfig.start} - ${dayConfig.end}`);
                }
            } else {
                // 24 hours in Nairobi timezone (no business hours restriction)
                const nairobiIterDate = new Date(iterDate.getTime() + NAIROBI_OFFSET * 60000);
                const year = nairobiIterDate.getUTCFullYear();
                const month = nairobiIterDate.getUTCMonth();
                const date = nairobiIterDate.getUTCDate();

                // Midnight in Nairobi
                dayStart = new Date(Date.UTC(year, month, date, 0, 0, 0, 0));
                dayStart.setMinutes(dayStart.getMinutes() - NAIROBI_OFFSET);

                // 23:59:59.999 in Nairobi
                dayEnd = new Date(Date.UTC(year, month, date, 23, 59, 59, 999));
                dayEnd.setMinutes(dayEnd.getMinutes() - NAIROBI_OFFSET);

                // If it's the very first day and we are already past 00:00, adjust
                if (dayStart < iterDate) {
                    dayStart = new Date(iterDate);
                }
            }

            // Only generate slots if day is open
            if (isOpen) {
                // Adjust dayStart if it is in the past relative to iterDate
                if (dayStart < iterDate) {
                    if (dayEnd > iterDate) {
                        dayStart = new Date(iterDate);
                    } else {
                        isOpen = false; // Already closed for today
                    }
                }

                if (isOpen) {
                    let slotStart = new Date(dayStart);
                    let slotsGeneratedForDay = 0;

                    while (slotStart < dayEnd) {
                        const slotEnd = new Date(slotStart);
                        slotEnd.setMinutes(slotEnd.getMinutes() + duration);

                        // Check if slot finishes before day end
                        if (slotEnd <= dayEnd) {
                            const slotStartNairobi = new Date(slotStart.getTime() + NAIROBI_OFFSET * 60000);
                            const slotEndNairobi = new Date(slotEnd.getTime() + NAIROBI_OFFSET * 60000);

                            console.log(`🕐 Slot: ${slotStartNairobi.toLocaleString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true,
                                timeZone: 'UTC'
                            })} → ${slotEndNairobi.toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true,
                                timeZone: 'UTC'
                            })} (${duration} min)`);

                            slots.push({
                                id: uuidv4(),
                                productId: product.id,
                                startTime: new Date(slotStart),
                                endTime: new Date(slotEnd),
                                isBooked: false,
                                date: new Date(slotStart).toISOString().split('T')[0],
                                status: 'available'
                            });

                            slotsGeneratedForDay++;
                        }

                        // Calculate next slot start
                        // Gap = bufferAfter (cleanup from previous slot) + bufferBefore (prep for next slot)
                        slotStart.setMinutes(
                            slotStart.getMinutes() +
                            duration +
                            bufferAfter +
                            bufferBefore
                        );
                    }

                    console.log(`📊 Generated ${slotsGeneratedForDay} slots for ${dayName}`);
                }
            }

            // Move to start of next day in Nairobi timezone
            const nairobiNextDay = new Date(iterDate.getTime() + NAIROBI_OFFSET * 60000);
            const nextYear = nairobiNextDay.getUTCFullYear();
            const nextMonth = nairobiNextDay.getUTCMonth();
            const nextDate = nairobiNextDay.getUTCDate();

            iterDate = new Date(Date.UTC(nextYear, nextMonth, nextDate + 1, 0, 0, 0, 0));
            iterDate.setMinutes(iterDate.getMinutes() - NAIROBI_OFFSET);
        }

        if (slots.length > 0) {
            console.log(`💾 Saving ${slots.length} total slots to database...`);
            const batchSize = 100;
            for (let i = 0; i < slots.length; i += batchSize) {
                await this.productSlotModel.bulkCreate(
                    slots.slice(i, i + batchSize)
                );
            }
            console.log(`✅ Successfully saved ${slots.length} slots`);
        } else {
            console.log('⚠️  No slots generated');
        }

        return slots;
    }

    async findAvailableSlots(
        productId: string,
        date: Date
    ): Promise<any> {

        try {


            const startOfDay = new Date(date + 'T00:00:00.000Z');
            const endOfDay = new Date(date + 'T23:59:59.999Z');

            // Fetch slots from database
            const slots = await this.productSlotModel.findAll({
                where: {
                    productId: productId,
                    date: date, // Direct date comparison (YYYY-MM-DD format)
                    status: 'available',
                    isBooked: false
                },
                order: [['startTime', 'ASC']],
                limit: 100 // Safety limit for one day
            });

            console.log(`Found ${slots.length} available slots for ${date}`);

            // Format slots for response
            const NAIROBI_OFFSET = 3 * 60; // UTC+3 in minutes

            const formattedSlots = slots.map(slot => {
                // Convert to Nairobi time for display
                const startNairobi = new Date(slot.startTime.getTime() + NAIROBI_OFFSET * 60000);
                const endNairobi = new Date(slot.endTime.getTime() + NAIROBI_OFFSET * 60000);

                const formatTime = (date: Date) => {
                    return date.toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                        timeZone: 'UTC'
                    });
                };

                return {
                    id: slot.id,
                    start: slot.startTime.toISOString(),
                    end: slot.endTime.toISOString(),
                    status: slot.status,
                    displayTime: `${formatTime(startNairobi)} - ${formatTime(endNairobi)}`
                };
            });

            return {
                formattedSlots
            };
        } catch (error) {
            throw error;
        }
    }

}