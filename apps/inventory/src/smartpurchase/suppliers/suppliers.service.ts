import {
    BadRequestException,
    Injectable,
    NotFoundException
} from '@nestjs/common';
import { Supplier } from './entities/supplier.entity';
import { ProductSupplier } from './entities/product-supplier.entity';
import { PurchaseOrder } from '../purchase-orders/entities/purchase-order.entity';
import type { CreateSupplierDto } from './dto/create-supplier.dto';
import type { UpdateSupplierDto } from './dto/update-supplier.dto';
import type { CreateProductSupplierDto } from './dto/create-product-supplier.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';

@Injectable()
export class SuppliersService {
    constructor(
        @InjectModel(Supplier)
        private readonly supplierModel: typeof Supplier,

        @InjectModel(ProductSupplier)
        private readonly productSupplierModel: typeof ProductSupplier,

        @InjectModel(PurchaseOrder)
        private readonly purchaseOrderModel: typeof PurchaseOrder
    ) {}

    /**
     * Update purchase order count for a specific supplier
     */
    async updateSupplierPOCount(
        supplierId: string,
        userId: string
    ): Promise<void> {
        const supplier = await this.supplierModel.findOne({
            where: { id: supplierId, userId }
        });

        if (!supplier) {
            throw new NotFoundException(
                `Supplier with ID ${supplierId} not found`
            );
        }

        const poCount = await this.purchaseOrderModel.count({
            where: {
                supplier_id: supplierId,
                userId
            }
        });

        await supplier.update({ purchase_order_count: poCount });
    }

    /**
     * Update purchase order counts for all suppliers
     */
    async updateAllSupplierPOCounts(userId: string): Promise<void> {
        const suppliers = await this.supplierModel.findAll({
            where: { userId }
        });

        for (const supplier of suppliers) {
            const poCount = await this.purchaseOrderModel.count({
                where: {
                    supplier_id: supplier.id,
                    userId
                }
            });

            await supplier.update({ purchase_order_count: poCount });
        }
    }

    /**
     * Sync purchase order counts for all suppliers (run once to populate existing data)
     * This should be called after adding the purchase_order_count column
     */
    async syncAllPOCounts(): Promise<{
        updated: number;
        details: Array<{
            supplier_id: string;
            supplier_name: string;
            supplier_code: string;
            userId: string;
            po_count: number;
        }>;
    }> {
        const suppliers = await this.supplierModel.findAll();
        const details: Array<{
            supplier_id: string;
            supplier_name: string;
            supplier_code: string;
            userId: string;
            po_count: number;
        }> = [];

        for (const supplier of suppliers) {
            const poCount = await this.purchaseOrderModel.count({
                where: {
                    supplier_id: supplier.id
                }
            });

            await supplier.update({ purchase_order_count: poCount });

            details.push({
                supplier_id: supplier.id,
                supplier_name: supplier.name,
                supplier_code: supplier.supplier_code,
                userId: supplier.userId,
                po_count: poCount
            });
        }

        return {
            updated: suppliers.length,
            details
        };
    }

    /**
     * Get suppliers with their purchase order count and rating (calculated in real-time)
     */
    async getSuppliersWithStats(userId: string): Promise<any[]> {
        const suppliers = await this.supplierModel.findAll({
            where: { userId },
            attributes: {
                exclude: ['purchase_order_count'],
                include: [
                    [
                        // Subquery to count purchase orders in real-time
                        this.supplierModel.sequelize!.literal(`(
              SELECT COUNT(*)::int
              FROM purchase_orders AS po
              WHERE po.supplier_id = "Supplier"."id"
            )`),
                        'po_count_calculated'
                    ]
                ]
            },
            order: [
                [
                    this.supplierModel.sequelize!.literal(
                        'po_count_calculated'
                    ),
                    'DESC'
                ]
            ]
        });

        return suppliers.map((supplier) => {
            const supplierData: any = supplier.toJSON();
            return {
                id: supplierData.id,
                name: supplierData.name,
                supplier_code: supplierData.supplier_code,
                contact_person: supplierData.contact_person,
                email: supplierData.email,
                phone: supplierData.phone,
                address: supplierData.address,
                tax_id: supplierData.tax_id,
                payment_terms: supplierData.payment_terms,
                lead_time: supplierData.lead_time,
                minimum_order_value: supplierData.minimum_order_value,
                performance_rating: supplierData.performance_rating || 0,
                purchase_order_count: parseInt(
                    String(supplierData.po_count_calculated || 0)
                ),
                is_active: supplierData.is_active,
                created_at: supplierData.created_at,
                updated_at: supplierData.updated_at
            };
        });
    }

    /**
     * Generate a unique supplier code
     * Format: SUP-{TIMESTAMP}-{RANDOM} for suppliers, PS-{TIMESTAMP}-{RANDOM} for product suppliers
     */
    private generateSupplierCode(prefix: string = 'SUP'): string {
        const timestamp = Date.now().toString().slice(-8);
        const random = Math.random().toString(36).substring(2, 8).toUpperCase();
        return `${prefix}-${timestamp}-${random}`;
    }

    /**
     * Generate a unique supplier code with database validation for Supplier table
     */
    private async generateUniqueSupplierCodeForSupplier(): Promise<string> {
        const maxAttempts = 10;

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const supplierCode = this.generateSupplierCode('SUP');

            const existingSupplier = await this.supplierModel.findOne({
                where: { supplier_code: supplierCode }
            });

            if (!existingSupplier) {
                return supplierCode;
            }

            await new Promise((resolve) => setTimeout(resolve, 1));
        }

        throw new BadRequestException(
            'Unable to generate unique supplier code. Please try again.'
        );
    }

    /**
     * Generate a unique supplier code with database validation for ProductSupplier table
     */
    private async generateUniqueSupplierCodeForProductSupplier(): Promise<string> {
        const maxAttempts = 10;

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const supplierCode = this.generateSupplierCode('PS');

            const existingSupplier = await this.productSupplierModel.findOne({
                where: { supplier_code: supplierCode }
            });

            if (!existingSupplier) {
                return supplierCode;
            }

            await new Promise((resolve) => setTimeout(resolve, 1));
        }

        throw new BadRequestException(
            'Unable to generate unique supplier code. Please try again.'
        );
    }

    async create(
        createSupplierDto: CreateSupplierDto,
        userId: string
    ): Promise<Supplier> {
        const maxRetries = 3;

        for (let retry = 0; retry < maxRetries; retry++) {
            try {
                const supplierCode =
                    await this.generateUniqueSupplierCodeForSupplier();

                return await this.supplierModel.create({
                    ...createSupplierDto,
                    supplier_code: supplierCode,
                    purchase_order_count: 0, // Initialize with 0
                    userId
                } as any);
            } catch (error) {
                if (
                    error.name === 'SequelizeUniqueConstraintError' &&
                    error.message?.includes('supplier_code') &&
                    retry < maxRetries - 1
                ) {
                    continue;
                }

                if (error.name === 'SequelizeValidationError') {
                    throw new BadRequestException(
                        `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
                    );
                }

                if (error.name === 'SequelizeUniqueConstraintError') {
                    throw new BadRequestException(
                        'Supplier with this information already exists'
                    );
                }

                throw error;
            }
        }

        throw new BadRequestException(
            'Failed to generate unique supplier code after multiple attempts. Please try again.'
        );
    }

    async findAll(userId: string): Promise<any[]> {
        const suppliers = await this.supplierModel.findAll({
            where: { userId },
            include: [ProductSupplier],
            attributes: {
                exclude: ['purchase_order_count'],
                include: [
                    [
                        // Subquery to count purchase orders in real-time
                        this.supplierModel.sequelize!.literal(`(
              SELECT COUNT(*)::int
              FROM purchase_orders AS po
              WHERE po.supplier_id = "Supplier"."id"
            )`),
                        'po_count_calculated'
                    ]
                ]
            },
            order: [
                [
                    this.supplierModel.sequelize!.literal(
                        'po_count_calculated'
                    ),
                    'DESC'
                ]
            ]
        });

        // Map to ensure purchase_order_count is included
        return suppliers.map((supplier) => {
            const supplierData: any = supplier.toJSON();
            return {
                ...supplierData,
                purchase_order_count: parseInt(
                    String(supplierData.po_count_calculated || 0)
                ),
                po_count_calculated: undefined // Remove the internal field
            };
        });
    }

    async findOne(id: string, userId: string): Promise<any> {
        const supplier = await this.supplierModel.findOne({
            where: { id, userId },
            include: [ProductSupplier],
            attributes: {
                exclude: ['purchase_order_count'],
                include: [
                    [
                        // Subquery to count purchase orders in real-time
                        this.supplierModel.sequelize!.literal(`(
              SELECT COUNT(*)::int
              FROM purchase_orders AS po
              WHERE po.supplier_id = "Supplier"."id"
            )`),
                        'po_count_calculated'
                    ]
                ]
            }
        });

        if (!supplier) {
            throw new NotFoundException(`Supplier with ID ${id} not found`);
        }

        // Ensure purchase_order_count is included in the response
        const supplierData: any = supplier.toJSON();
        return {
            ...supplierData,
            purchase_order_count: parseInt(
                String(supplierData.po_count_calculated || 0)
            ),
            po_count_calculated: undefined // Remove the internal field
        };
    }

    async update(
        id: string,
        updateSupplierDto: UpdateSupplierDto,
        userId: string
    ): Promise<Supplier> {
        const supplier = await this.findOne(id, userId);

        if (!supplier) {
            throw new NotFoundException(`Supplier with ID ${id} not found`);
        }

        try {
            await this.supplierModel.update(updateSupplierDto, {
                where: { id, userId }
            });

            return await this.findOne(id, userId); // return the updated supplier
        } catch (error) {
            if (error.name === 'SequelizeValidationError') {
                throw new BadRequestException(
                    `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
                );
            }

            throw error;
        }
    }

    async remove(id: string, userId: string): Promise<void> {
        const supplier = await this.findOne(id, userId);
        await supplier.destroy();
    }

    async addProductSupplier(
        createProductSupplierDto: CreateProductSupplierDto,
        userId: string
    ): Promise<ProductSupplier> {
        const maxRetries = 3;

        for (let retry = 0; retry < maxRetries; retry++) {
            try {
                if (!createProductSupplierDto.product_id) {
                    throw new BadRequestException('Product ID is required');
                }
                if (!createProductSupplierDto.variant_id) {
                    throw new BadRequestException('Variant ID is required');
                }

                const supplierCode =
                    await this.generateUniqueSupplierCodeForProductSupplier();

                return await this.productSupplierModel.create({
                    ...createProductSupplierDto,
                    supplier_code: supplierCode,
                    userId
                } as any);
            } catch (error) {
                if (
                    error.name === 'SequelizeUniqueConstraintError' &&
                    error.message?.includes('supplier_code') &&
                    retry < maxRetries - 1
                ) {
                    continue;
                }

                if (error.message?.includes('not found')) {
                    throw new NotFoundException(error.message);
                }

                if (error.name === 'SequelizeValidationError') {
                    throw new BadRequestException(
                        `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
                    );
                }

                if (error.name === 'SequelizeUniqueConstraintError') {
                    throw new BadRequestException(
                        'Product supplier mapping already exists'
                    );
                }

                throw error;
            }
        }

        throw new BadRequestException(
            'Failed to generate unique supplier code after multiple attempts. Please try again.'
        );
    }

    async getAllProductSuppliers(
        userId: string,
        supplier_id?: string
    ): Promise<ProductSupplier[]> {
        const whereClause: any = { userId };
        if (supplier_id) {
            whereClause.supplier_id = supplier_id;
        }

        return this.productSupplierModel.findAll({
            where: whereClause,
            include: [Supplier]
        });
    }

    async getProductSuppliers(
        productId: string,
        userId: string
    ): Promise<ProductSupplier[]> {
        return this.productSupplierModel.findAll({
            where: { product_id: productId, userId },
            include: [Supplier]
        });
    }

    async getBestSupplierForProduct(
        variantId: string,
        userId: string
    ): Promise<ProductSupplier | null> {
        return this.productSupplierModel.findOne({
            where: { variant_id: variantId, is_primary: true, userId },
            include: [Supplier]
        });
    }

    async updateProductSupplier(
        id: string,
        updateProductSupplierDto: any,
        userId: string
    ): Promise<ProductSupplier | null> {
        const maxRetries = 3;

        for (let retry = 0; retry < maxRetries; retry++) {
            try {
                const existingProductSupplier =
                    await this.productSupplierModel.findOne({
                        where: { id, userId }
                    });

                if (!existingProductSupplier) {
                    throw new NotFoundException('Product supplier not found');
                }

                if (
                    updateProductSupplierDto.product_id !== undefined &&
                    !updateProductSupplierDto.product_id
                ) {
                    throw new BadRequestException('Product ID is required');
                }
                if (
                    updateProductSupplierDto.variant_id !== undefined &&
                    !updateProductSupplierDto.variant_id
                ) {
                    throw new BadRequestException('Variant ID is required');
                }

                await existingProductSupplier.update(updateProductSupplierDto);

                return await this.productSupplierModel.findOne({
                    where: { id, userId },
                    include: [Supplier]
                });
            } catch (error) {
                if (
                    error.name === 'SequelizeUniqueConstraintError' &&
                    error.message?.includes('supplier_code') &&
                    retry < maxRetries - 1
                ) {
                    const supplierCode =
                        await this.generateUniqueSupplierCodeForProductSupplier();
                    updateProductSupplierDto.supplier_code = supplierCode;
                    continue;
                }

                if (error.message?.includes('not found')) {
                    throw new NotFoundException(error.message);
                }

                if (error.name === 'SequelizeValidationError') {
                    throw new BadRequestException(
                        `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
                    );
                }

                if (error.name === 'SequelizeUniqueConstraintError') {
                    throw new BadRequestException(
                        'Product supplier mapping already exists with these details'
                    );
                }

                throw error;
            }
        }

        throw new BadRequestException(
            'Failed to update product supplier after multiple attempts. Please try again.'
        );
    }

    async deleteProductSupplier(
        id: string,
        userId: string
    ): Promise<{ message: string }> {
        try {
            const existingProductSupplier =
                await this.productSupplierModel.findOne({
                    where: { id, userId }
                });

            if (!existingProductSupplier) {
                throw new NotFoundException('Product supplier not found');
            }

            await existingProductSupplier.destroy();

            return { message: 'Product supplier deleted successfully' };
        } catch (error) {
            if (error.message?.includes('not found')) {
                throw new NotFoundException(error.message);
            }

            if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw new BadRequestException(
                    'Cannot delete product supplier as it is referenced by other records'
                );
            }

            throw error;
        }
    }

    async getProductSupplierById(
        id: string,
        userId: string
    ): Promise<ProductSupplier> {
        try {
            const productSupplier = await this.productSupplierModel.findOne({
                where: { id, userId },
                include: [Supplier]
            });

            if (!productSupplier) {
                throw new NotFoundException('Product supplier not found');
            }

            return productSupplier;
        } catch (error) {
            if (error.message?.includes('not found')) {
                throw new NotFoundException(error.message);
            }

            throw error;
        }
    }

    async getProductSupplierByCode(
        supplierCode: string,
        userId: string
    ): Promise<ProductSupplier | null> {
        return this.productSupplierModel.findOne({
            where: { supplier_code: supplierCode, userId },
            include: [Supplier]
        });
    }
}
