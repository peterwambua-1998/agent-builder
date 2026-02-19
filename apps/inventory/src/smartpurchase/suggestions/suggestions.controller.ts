import { Controller } from '@nestjs/common';
import { MessagePattern, RpcException } from '@nestjs/microservices';
import { SuggestionsService } from './suggestions.service';
import { UrgencyLevel } from './entities/po-suggestion.entity';

@Controller()
export class SuggestionsController {
    constructor(private readonly suggestionsService: SuggestionsService) {}

    @MessagePattern('smartpurchase.suggestions.create')
    async create(
        payload: any & {
            userId: string;
            projectId: string;
            authorization?: string;
            product_id: string;
            variant_id: string;
            supplier_id: string;
            suggested_quantity?: number;
            urgency_level?: UrgencyLevel;
            reason?: string;
            current_stock?: number;
            avg_daily_sales?: number;
            days_to_stockout?: number;
        }
    ) {
        try {
            console.log('Controller received payload:', payload);

            // Extract the userId, projectId and authorization from the flat payload
            const { userId, projectId, authorization, ...createSuggestionDto } =
                payload;

            // Validate required fields
            if (!userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'Missing required parameter: userId',
                    timestamp: new Date().toISOString()
                });
            }

            if (!projectId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Project ID is required',
                    error: 'Missing required parameter: projectId',
                    timestamp: new Date().toISOString()
                });
            }

            if (!createSuggestionDto.product_id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Product ID is required',
                    error: 'Missing required parameter: product_id',
                    timestamp: new Date().toISOString()
                });
            }

            if (!createSuggestionDto.variant_id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Variant ID is required',
                    error: 'Missing required parameter: variant_id',
                    timestamp: new Date().toISOString()
                });
            }

            if (!createSuggestionDto.supplier_id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Supplier ID is required',
                    error: 'Missing required parameter: supplier_id',
                    timestamp: new Date().toISOString()
                });
            }

            // Call the service with all required parameters
            const suggestion = await this.suggestionsService.create(
                createSuggestionDto,
                userId,
                projectId
            );

            return {
                success: true,
                data: suggestion,
                message: 'Suggestion created successfully',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Controller error:', error);

            // Handle RpcException specifically
            if (error instanceof RpcException) {
                throw error;
            }

            // Handle validation errors
            if (
                error.message.includes('required') ||
                error.message.includes('Validation failed')
            ) {
                throw new RpcException({
                    statusCode: 400,
                    message: error.message,
                    error: 'Validation Error',
                    timestamp: new Date().toISOString()
                });
            }

            // Handle all other errors as internal server errors
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to create suggestion',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.findOne')
    async findOne(
        payload: any & { userId: string; authorization?: string; id: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, ...rest } = payload;

            if (!id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Suggestion ID is required',
                    error: 'Missing required parameter: id',
                    timestamp: new Date().toISOString()
                });
            }

            const suggestion = await this.suggestionsService.findOne(
                id,
                userId
            );
            return {
                success: true,
                data: suggestion,
                message: 'Suggestion retrieved successfully',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            const statusCode = error.message.includes('not found') ? 404 : 500;

            throw new RpcException({
                statusCode,
                message:
                    statusCode === 404
                        ? 'Suggestion not found'
                        : 'Failed to retrieve suggestion',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.findAll')
    async findAll(
        payload: any & {
            userId: string;
            authorization?: string;
            urgency?: string;
            product_id?: number;
            variant_id?: number;
            supplier_id?: number;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ...filterData } = payload;

            const filters: any = {};
            if (filterData.urgency) filters.urgency = filterData.urgency;
            if (filterData.product_id)
                filters.product_id = filterData.product_id;
            if (filterData.variant_id)
                filters.variant_id = filterData.variant_id;
            if (filterData.supplier_id)
                filters.supplier_id = filterData.supplier_id;

            const suggestions = await this.suggestionsService.findAll(
                filters,
                userId
            );

            return {
                success: true,
                data: suggestions,
                message: 'Suggestions retrieved successfully',
                count: suggestions.length,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to retrieve suggestions',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.update')
    async update(
        payload: any & {
            userId: string;
            authorization?: string;
            id: string;
            product_id?: string;
            variant_id?: string;
            supplier_id?: string;
            suggested_quantity?: number;
            urgency_level?: UrgencyLevel;
            reason?: string;
            current_stock?: number;
            avg_daily_sales?: number;
            days_to_stockout?: number;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, ...updateData } = payload;

            if (!id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Suggestion ID is required',
                    error: 'Missing required parameter: id',
                    timestamp: new Date().toISOString()
                });
            }

            const suggestion = await this.suggestionsService.update(
                id,
                updateData,
                userId
            );
            return {
                success: true,
                data: suggestion,
                message: 'Suggestion updated successfully',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            const statusCode = error.message.includes('not found') ? 404 : 500;

            throw new RpcException({
                statusCode,
                message:
                    statusCode === 404
                        ? 'Suggestion not found'
                        : 'Failed to update suggestion',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.delete')
    async delete(
        payload: any & { userId: string; authorization?: string; id: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, ...rest } = payload;

            if (!id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Suggestion ID is required',
                    error: 'Missing required parameter: id',
                    timestamp: new Date().toISOString()
                });
            }

            const result = await this.suggestionsService.delete(id, userId);

            if (!result) {
                throw new RpcException({
                    statusCode: 404,
                    message: 'Suggestion not found',
                    error: `Suggestion with ID ${id} does not exist`,
                    timestamp: new Date().toISOString()
                });
            }

            return {
                success: true,
                message: 'Suggestion deleted successfully',
                deletedId: id,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            if (error instanceof RpcException) {
                throw error;
            }

            throw new RpcException({
                statusCode: 500,
                message: 'Failed to delete suggestion',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.deleteMultiple')
    async deleteMultiple(
        payload: any & { userId: string; authorization?: string; ids: number[] }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ids, ...rest } = payload;

            if (!ids || !Array.isArray(ids) || ids.length === 0) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Array of suggestion IDs is required',
                    error: 'Missing required parameter: ids',
                    timestamp: new Date().toISOString()
                });
            }

            const deletedCount = await this.suggestionsService.deleteMultiple(
                ids,
                userId
            );
            return {
                success: true,
                message: `${deletedCount} suggestions deleted successfully`,
                deletedCount,
                deletedIds: ids,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to delete suggestions',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.generate')
    async generateSuggestions(
        payload: any & { userId: string; authorization?: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ...rest } = payload;

            await this.suggestionsService.generateSuggestions();
            return {
                success: true,
                message: 'Suggestions generated successfully',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to generate suggestions',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.findByUrgency')
    async findByUrgency(
        payload: any & {
            userId: string;
            authorization?: string;
            urgency_level: UrgencyLevel;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, urgency_level, ...rest } = payload;

            if (!urgency_level) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Urgency level is required',
                    error: 'Missing required parameter: urgency_level',
                    timestamp: new Date().toISOString()
                });
            }

            const suggestions = await this.suggestionsService.findByUrgency(
                urgency_level,
                userId
            );
            return {
                success: true,
                data: suggestions,
                message: 'Suggestions retrieved successfully',
                count: suggestions.length,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to retrieve suggestions by urgency',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.findByProduct')
    async findByProduct(
        payload: any & {
            userId: string;
            authorization?: string;
            product_id: string;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, product_id, ...rest } = payload;

            if (!product_id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Product ID is required',
                    error: 'Missing required parameter: product_id',
                    timestamp: new Date().toISOString()
                });
            }

            const suggestions = await this.suggestionsService.findByProduct(
                product_id,
                userId
            );
            return {
                success: true,
                data: suggestions,
                message: 'Suggestions retrieved successfully',
                count: suggestions.length,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to retrieve suggestions by product',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.findByVariant')
    async findByVariant(
        payload: any & {
            userId: string;
            authorization?: string;
            variant_id: string;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, variant_id, ...rest } = payload;

            if (!variant_id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Variant ID is required',
                    error: 'Missing required parameter: variant_id',
                    timestamp: new Date().toISOString()
                });
            }

            const suggestions = await this.suggestionsService.findByVariant(
                variant_id,
                userId
            );
            return {
                success: true,
                data: suggestions,
                message: 'Suggestions retrieved successfully',
                count: suggestions.length,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to retrieve suggestions by variant',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.findBySupplier')
    async findBySupplier(
        payload: any & {
            userId: string;
            authorization?: string;
            supplier_id: string;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, supplier_id, ...rest } = payload;

            if (!supplier_id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Supplier ID is required',
                    error: 'Missing required parameter: supplier_id',
                    timestamp: new Date().toISOString()
                });
            }

            const suggestions = await this.suggestionsService.findBySupplier(
                supplier_id,
                userId
            );
            return {
                success: true,
                data: suggestions,
                message: 'Suggestions retrieved successfully',
                count: suggestions.length,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to retrieve suggestions by supplier',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.updateUrgency')
    async updateUrgency(
        payload: any & {
            userId: string;
            authorization?: string;
            id: string;
            urgency_level: UrgencyLevel;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, urgency_level, ...rest } =
                payload;

            if (!id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Suggestion ID is required',
                    error: 'Missing required parameter: id',
                    timestamp: new Date().toISOString()
                });
            }
            if (!urgency_level) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Urgency level is required',
                    error: 'Missing required parameter: urgency_level',
                    timestamp: new Date().toISOString()
                });
            }

            const suggestion = await this.suggestionsService.updateUrgency(
                id,
                urgency_level,
                userId
            );
            return {
                success: true,
                data: suggestion,
                message: 'Suggestion urgency updated successfully',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            const statusCode = error.message.includes('not found') ? 404 : 500;

            throw new RpcException({
                statusCode,
                message:
                    statusCode === 404
                        ? 'Suggestion not found'
                        : 'Failed to update suggestion urgency',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.updateStock')
    async updateStock(
        payload: any & {
            userId: string;
            authorization?: string;
            id: string;
            current_stock?: number;
            avg_daily_sales?: number;
            days_to_stockout?: number;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, ...stockData } = payload;

            if (!id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Suggestion ID is required',
                    error: 'Missing required parameter: id',
                    timestamp: new Date().toISOString()
                });
            }

            const suggestion = await this.suggestionsService.updateStockInfo(
                id,
                stockData,
                userId
            );
            return {
                success: true,
                data: suggestion,
                message: 'Suggestion stock information updated successfully',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            const statusCode = error.message.includes('not found') ? 404 : 500;

            throw new RpcException({
                statusCode,
                message:
                    statusCode === 404
                        ? 'Suggestion not found'
                        : 'Failed to update suggestion stock info',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.findCritical')
    async findCritical(
        payload: any & { userId: string; authorization?: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ...rest } = payload;

            const suggestions =
                await this.suggestionsService.findCriticalSuggestions(userId);
            return {
                success: true,
                data: suggestions,
                message: 'Critical suggestions retrieved successfully',
                count: suggestions.length,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to retrieve critical suggestions',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.suggestions.findApproachingStockout')
    async findApproachingStockout(
        payload: any & { userId: string; authorization?: string; days?: number }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, days, ...rest } = payload;

            const daysParam = days || 7;
            const suggestions =
                await this.suggestionsService.findApproachingStockout(
                    daysParam,
                    userId
                );
            return {
                success: true,
                data: suggestions,
                message: `Suggestions approaching stockout within ${daysParam} days retrieved successfully`,
                count: suggestions.length,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: 'Failed to retrieve suggestions approaching stockout',
                error: error.message,
                details: error.stack,
                timestamp: new Date().toISOString()
            });
        }
    }
}
