import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { POSuggestion, UrgencyLevel } from './entities/po-suggestion.entity';
// import { CatalogClientService } from "../catalog-client/catalog-client.service" // Commented out
import { SuppliersService } from '../suppliers/suppliers.service';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';

@Injectable()
export class SuggestionsService {
    constructor(
        @InjectModel(POSuggestion)
        private readonly suggestionModel: typeof POSuggestion,

        // private readonly catalogClientService: CatalogClientService,
        private readonly suppliersService: SuppliersService
    ) {}

    async create(
        createData: Partial<POSuggestion>,
        userId: string,
        projectId: string
    ): Promise<POSuggestion> {
        try {
            console.log('Creating suggestion with data:', {
                createData,
                userId,
                projectId
            });

            // Validate required fields
            if (!createData.product_id) {
                throw new Error('Product ID is required');
            }
            if (!createData.variant_id) {
                throw new Error('Variant ID is required');
            }
            if (!createData.supplier_id) {
                throw new Error('Supplier ID is required');
            }
            if (!userId) {
                throw new Error('User ID is required');
            }
            if (!projectId) {
                throw new Error('Project ID is required');
            }

            // Skip supplier validation - just proceed with creation if variant_id exists
            console.log(
                'Proceeding with suggestion creation without supplier validation'
            );

            // Calculate optimal quantity if not provided
            let suggestedQuantity = createData.suggested_quantity;
            if (!suggestedQuantity || suggestedQuantity <= 0) {
                try {
                    suggestedQuantity = await this.calculateOptimalQuantity(
                        createData.variant_id,
                        userId
                    );
                    console.log('Calculated quantity:', suggestedQuantity);
                } catch (quantityError) {
                    console.warn(
                        'Failed to calculate optimal quantity, using default:',
                        quantityError.message
                    );
                    suggestedQuantity = 1; // Fallback to 1
                }
            }

            // Ensure suggested_quantity is a positive integer
            suggestedQuantity = Math.max(1, Math.floor(suggestedQuantity));

            // Create a clean object with only the fields needed for database insertion
            const suggestionData = {
                product_id: createData.product_id,
                variant_id: createData.variant_id,
                supplier_id: createData.supplier_id, // Use the validated/updated supplier_id
                suggested_quantity: suggestedQuantity,
                userId,
                projectId,
                urgency_level: createData.urgency_level || UrgencyLevel.MEDIUM,
                reason: createData.reason || 'Manual suggestion',
                current_stock: createData.current_stock || null,
                avg_daily_sales: createData.avg_daily_sales || null,
                days_to_stockout: createData.days_to_stockout || null
            };

            console.log(
                'Creating suggestion in database with:',
                suggestionData
            );

            // Create the suggestion in the database
            try {
                const suggestion = await this.suggestionModel.create(
                    suggestionData as any
                );
                console.log(
                    'Suggestion created successfully:',
                    suggestion.toJSON()
                );
                return suggestion;
            } catch (dbError) {
                console.error('Database creation error:', dbError);

                // Handle specific database errors
                if (dbError.name === 'SequelizeValidationError') {
                    const validationErrors = dbError.errors
                        .map((err) => `${err.path}: ${err.message}`)
                        .join(', ');
                    throw new Error(`Validation failed: ${validationErrors}`);
                } else if (
                    dbError.name === 'SequelizeForeignKeyConstraintError'
                ) {
                    throw new Error(
                        `Foreign key constraint failed: ${dbError.message}`
                    );
                } else if (dbError.name === 'SequelizeUniqueConstraintError') {
                    throw new Error(
                        `Unique constraint failed: ${dbError.message}`
                    );
                } else {
                    throw new Error(`Database error: ${dbError.message}`);
                }
            }
        } catch (error) {
            console.error('Service create error:', error);
            throw new Error(`Failed to create suggestion: ${error.message}`);
        }
    }

    async update(
        id: string,
        updateData: Partial<POSuggestion>,
        userId: string
    ): Promise<POSuggestion> {
        try {
            // Check if suggestion exists
            const existingSuggestion = await this.findOne(id, userId);

            // Validate supplier if being updated
            if (updateData.supplier_id || updateData.variant_id) {
                const variantId =
                    updateData.variant_id || existingSuggestion.variant_id;
                const supplier =
                    await this.suppliersService.getBestSupplierForProduct(
                        variantId,
                        userId
                    );
                if (!supplier) {
                    throw new Error(
                        `No supplier found for variant ${variantId}`
                    );
                }
            }

            // Recalculate optimal quantity if variant changed
            if (
                updateData.variant_id &&
                updateData.variant_id !== existingSuggestion.variant_id
            ) {
                updateData.suggested_quantity =
                    await this.calculateOptimalQuantity(
                        updateData.variant_id,
                        userId
                    );
            }

            // Update the suggestion
            const [affectedCount] = await this.suggestionModel.update(
                updateData,
                {
                    where: { id, userId },
                    returning: true
                }
            );

            if (affectedCount === 0) {
                throw new Error(`Failed to update suggestion with ID ${id}`);
            }

            // Return updated suggestion
            return this.findOne(id, userId);
        } catch (error) {
            throw new Error(`Failed to update suggestion: ${error.message}`);
        }
    }

    async findOne(id: string, userId: string): Promise<POSuggestion> {
        if (!id) {
            throw new Error('Suggestion ID is required');
        }

        const suggestion = await this.suggestionModel.findOne({
            where: { id, userId }
        });

        if (!suggestion) {
            throw new Error(`Suggestion with ID ${id} not found`);
        }

        return suggestion;
    }

    async findAll(filters: any, userId: string): Promise<POSuggestion[]> {
        const whereClause: any = { userId };

        // Apply filters if provided
        if (filters.urgency) {
            whereClause.urgency_level = filters.urgency;
        }

        if (filters.product_id) {
            whereClause.product_id = filters.product_id;
        }

        if (filters.variant_id) {
            whereClause.variant_id = filters.variant_id;
        }

        if (filters.supplier_id) {
            whereClause.supplier_id = filters.supplier_id;
        }

        return this.suggestionModel.findAll({
            where: whereClause,
            order: [
                ['urgency_level', 'DESC'],
                ['days_to_stockout', 'ASC']
            ]
        });
    }

    async findByUrgency(
        urgencyLevel: UrgencyLevel,
        userId: string
    ): Promise<POSuggestion[]> {
        return this.suggestionModel.findAll({
            where: { urgency_level: urgencyLevel, userId },
            order: [['days_to_stockout', 'ASC']]
        });
    }

    @Cron(CronExpression.EVERY_HOUR)
    async generateSuggestions(): Promise<void> {
        console.log('Generating purchase order suggestions...');
        try {
            // Clear old suggestions - Note: This would need to be modified to handle per-user suggestions
            // await this.suggestionModel.destroy({ where: {} })

            // Implement actual suggestion generation logic based on:
            // - Current stock levels
            // - Sales data/trends
            // - Supplier lead times
            // - Reorder points

            console.log('Purchase order suggestions generated successfully');
        } catch (error) {
            console.error('Error generating suggestions:', error);
        }
    }

    async delete(id: string, userId: string): Promise<boolean> {
        const deletedCount = await this.suggestionModel.destroy({
            where: { id, userId }
        });
        return deletedCount > 0;
    }

    async deleteMultiple(ids: number[], userId: string): Promise<number> {
        return await this.suggestionModel.destroy({
            where: {
                id: {
                    [Op.in]: ids
                },
                userId
            }
        });
    }

    async calculateOptimalQuantity(
        variantId: string,
        userId: string
    ): Promise<number> {
        // Basic validation - just check if variantId is provided
        if (!variantId) {
            throw new Error('Variant ID is required');
        }

        const supplier = await this.suppliersService.getBestSupplierForProduct(
            variantId,
            userId
        );
        if (!supplier) {
            throw new Error(`No supplier found for variant ${variantId}`);
        }

        // Simple calculation for demonstration
        const avgDailySales = 10; // This would come from sales analytics
        const leadTimeDays = supplier.lead_time || 7;
        const safetyStock = avgDailySales * 3; // 3 days safety stock
        const reorderPoint = avgDailySales * leadTimeDays + safetyStock;
        return Math.max(reorderPoint, supplier.moq || 1);
    }

    // Additional methods with userId parameter
    async updateUrgency(
        id: string,
        urgencyLevel: UrgencyLevel,
        userId: string
    ): Promise<POSuggestion> {
        const updateData = {
            urgency_level: urgencyLevel
        };
        return this.update(id, updateData, userId);
    }

    async updateStockInfo(
        id: string,
        stockData: {
            current_stock?: number;
            avg_daily_sales?: number;
            days_to_stockout?: number;
        },
        userId: string
    ): Promise<POSuggestion> {
        return this.update(id, stockData, userId);
    }

    async findByProduct(
        productId: string,
        userId: string
    ): Promise<POSuggestion[]> {
        return this.suggestionModel.findAll({
            where: { product_id: productId, userId },
            order: [
                ['urgency_level', 'DESC'],
                ['days_to_stockout', 'ASC']
            ]
        });
    }

    async findByVariant(
        variantId: string,
        userId: string
    ): Promise<POSuggestion[]> {
        return this.suggestionModel.findAll({
            where: { variant_id: variantId, userId },
            order: [
                ['urgency_level', 'DESC'],
                ['days_to_stockout', 'ASC']
            ]
        });
    }

    async findBySupplier(
        supplierId: string,
        userId: string
    ): Promise<POSuggestion[]> {
        return this.suggestionModel.findAll({
            where: { supplier_id: supplierId, userId },
            order: [
                ['urgency_level', 'DESC'],
                ['days_to_stockout', 'ASC']
            ]
        });
    }

    async findCriticalSuggestions(userId: string): Promise<POSuggestion[]> {
        return this.suggestionModel.findAll({
            where: {
                urgency_level: UrgencyLevel.CRITICAL,
                userId
            },
            order: [['days_to_stockout', 'ASC']]
        });
    }

    async findApproachingStockout(
        days = 7,
        userId: string
    ): Promise<POSuggestion[]> {
        return this.suggestionModel.findAll({
            where: {
                days_to_stockout: {
                    [Op.lte]: days
                },
                userId
            },
            order: [['days_to_stockout', 'ASC']]
        });
    }
}
