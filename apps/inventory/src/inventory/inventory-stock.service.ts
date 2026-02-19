import {
    Injectable,
    BadRequestException,
    NotFoundException,
    Logger,
    Inject
} from '@nestjs/common';
import type { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';

import { InventoryStock } from './models/inventory-stock.model';
import { InventoryLocation } from '../locations/models/inventory-location.model';

import type { CreateStockDto } from './dto/create-stock.dto';
import type { AdjustStockDto } from './dto/adjust-stock.dto';
import type { TransferStockDto } from './dto/transfer-stock.dto';

import { LocationsService } from '../locations/locations.service';
import { StockMovementsService } from '../stock-movements/stock-movements.service';
import { LowStockAlertsService } from '../low-stock-alerts/low-stock-alert.service';
import { CatalogServiceClient } from '../catalog.client.service';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { StockMovement } from '../stock-movements/models/stock-movement.model';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class InventoryStockService {
    private readonly logger = new Logger('InventoryStockService');

    constructor(
        @InjectModel(InventoryStock)
        private readonly stockModel: typeof InventoryStock,

        @InjectModel(InventoryLocation)
        private readonly locationModel: typeof InventoryLocation,

        @InjectModel(StockMovement)
        private readonly stockMovementModel: typeof StockMovement,

        private readonly locationsService: LocationsService,

        private readonly stockMovementsService: StockMovementsService,

        private readonly lowStockAlertsService: LowStockAlertsService,

        private readonly catalogServiceClient: CatalogServiceClient,

        @InjectConnection()
        private readonly sequelize: Sequelize,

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

    private validateParameters(params: Record<string, any>): void {
        for (const [key, value] of Object.entries(params)) {
            if (value === undefined || value === null || value === '') {
                throw new BadRequestException(`Invalid parameter: ${key}`);
            }
        }
    }

    private async validateLocationExists(
        locationId: string,
        projectId: string
    ): Promise<void> {
        this.logger.log(
            `Validating locationId: ${locationId} for projectId: ${projectId}`
        );

        const location = await this.locationModel.findOne({
            where: { id: locationId }
        });

        if (!location) {
            throw new NotFoundException(`Location ${locationId} not found.`);
        }

        if (location.projectId !== projectId) {
            throw new NotFoundException(
                `Location ${locationId} does not belong to project ${projectId}`
            );
        }
    }

    private async validateVariantExists(variantId: string): Promise<void> {
        const isValid =
            await this.catalogServiceClient.validateProductVariant(variantId);
        if (!isValid) {
            throw new NotFoundException(
                `Product variant ${variantId} not found`
            );
        }
    }

    private async fetchVariantDetails(
        variantIds: string[]
    ): Promise<Record<string, any>> {
        if (!variantIds.length) return {};

        try {
            return await this.catalogServiceClient.getMultipleProductVariants(
                variantIds
            );
        } catch (error) {
            this.logger.warn(
                `Failed to fetch variant details: ${error.message}`
            );
            return {};
        }
    }

    private async enrichStocksWithVariants(
        stocks: InventoryStock[]
    ): Promise<any[]> {
        const variantIds = [...new Set(stocks.map((stock) => stock.variantId))];
        const variants = await this.fetchVariantDetails(variantIds);

        return stocks.map((stock) => ({
            ...stock.toJSON(),
            variant: variants[stock.variantId] || null
        }));
    }

    private async enrichMovementsWithVariants(
        movements: any[]
    ): Promise<any[]> {
        const variantIds = [
            ...new Set(movements.map((movement) => movement.variant_id))
        ];
        const variants = await this.fetchVariantDetails(variantIds);

        return movements.map((movement) => ({
            ...movement.toJSON(),
            variant: variants[movement.variant_id] || null
        }));
    }

    async createOrUpdateStock(
        projectId: string,
        createStockDto: CreateStockDto,
        userId: string
    ): Promise<InventoryStock> {
        const transaction = await this.sequelize.transaction();
        try {
            this.logger.log(
                `createOrUpdateStock called for project ${projectId} with DTO: ${JSON.stringify(createStockDto)}`
            );

            await this.ensureProjectExists(userId, projectId);

            console.log('createStockDto', createStockDto);

            const { variant_id, location_id, quantity, reservedQuantity } =
                createStockDto;

            this.validateParameters({
                projectId,
                variant_id,
                location_id,
                quantity
            });

            if (quantity < 0)
                throw new BadRequestException('Quantity cannot be negative');

            await this.validateLocationExists(location_id, projectId);
            await this.validateVariantExists(variant_id);

            const [stock, created] = await this.stockModel.findOrCreate({
                where: {
                    variantId: variant_id,
                    locationId: location_id,
                    projectId
                },
                defaults: {
                    quantity,
                    reservedQuantity: reservedQuantity,
                    projectId,
                    variantId: variant_id,
                    locationId: location_id
                },
                transaction
            });

            const previousQuantity = created ? 0 : stock.quantity;

            if (!created) {
                await stock.update(
                    {
                        quantity,
                        reservedQuantity: reservedQuantity
                    },
                    { transaction }
                );
            }

            const quantityDifference = quantity - previousQuantity;
            if (quantityDifference !== 0) {
                await this.stockMovementsService.create(
                    {
                        projectId,
                        variant_id,
                        quantity: quantityDifference,
                        reference_type: 'manual_adjustment',
                        notes: created
                            ? 'Initial stock setup'
                            : 'Manual stock adjustment',
                        created_by: userId,
                        userId
                    },
                    transaction
                );
            }

            try {
                const threshold =
                    await this.lowStockAlertsService.getThreshold(variant_id);
                if (quantity <= threshold) {
                    await this.lowStockAlertsService.createOrUpdateAlert(
                        variant_id,
                        quantity,
                        projectId
                    );
                }
            } catch (alertError) {
                this.logger.warn(
                    `Low stock alert failed: ${alertError.message}`
                );
            }

            await transaction.commit();
            await stock.reload();

            return stock;
        } catch (error) {
            await transaction.rollback();
            this.logger.error(
                `Error in createOrUpdateStock: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async getStockByVariant(
        projectId: string,
        variant_id: string
    ): Promise<any> {
        try {
            this.logger.log(
                `getStockByVariant called with projectId: ${projectId}, variant_id: ${variant_id}`
            );

            await this.validateVariantExists(variant_id);

            const stocks = await this.stockModel.findAll({
                where: {
                    variantId: variant_id,
                    projectId
                },
                include: [
                    {
                        model: InventoryLocation,
                        as: 'location',
                        attributes: ['id', 'name', 'address'],
                        required: false
                    }
                ]
            });

            // Fetch variant details
            const variant =
                await this.catalogServiceClient.getProductVariant(variant_id);

            const totalQuantity = stocks.reduce(
                (sum, stock) => sum + Number(stock.quantity || 0),
                0
            );
            const totalReserved = stocks.reduce(
                (sum, stock) => sum + Number(stock.reservedQuantity || 0),
                0
            );
            const availableQuantity = Math.max(
                0,
                totalQuantity - totalReserved
            );

            return {
                variant_id,
                variant,
                stocks: stocks.map((stock) => ({
                    ...stock.toJSON(),
                    quantity: Number(Number(stock.quantity).toFixed(2)),
                    reservedQuantity: Number(
                        Number(stock.reservedQuantity).toFixed(2)
                    ),
                    total_quantity: Number(Number(stock.quantity).toFixed(2)),
                    total_reserved: Number(
                        Number(stock.reservedQuantity).toFixed(2)
                    )
                })),
                totals: {
                    total_quantity: Number(totalQuantity.toFixed(2)),
                    total_reserved: Number(totalReserved.toFixed(2)),
                    available_quantity: Number(availableQuantity.toFixed(2))
                }
            };
        } catch (error) {
            this.logger.error(
                `Error in getStockByVariant: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async getStockByLocation(
        projectId: string,
        userId: string,
        location_id: string,
        page = 1,
        limit = 10
    ): Promise<any> {
        try {
            this.logger.log(
                `getStockByLocation called with projectId: ${projectId}, location_id: ${location_id}`
            );

            this.validateParameters({ projectId, location_id });

            await this.ensureProjectExists(userId, projectId);

            const offset = (page - 1) * limit;
            await this.validateLocationExists(location_id, projectId);

            const { count, rows } = await this.stockModel.findAndCountAll({
                where: {
                    locationId: location_id,
                    projectId,
                    userId
                },
                limit: Math.max(
                    1,
                    Math.min(100, Number.parseInt(limit.toString()))
                ),
                offset: Math.max(0, Number.parseInt(offset.toString())),
                order: [['variantId', 'ASC']]
            });

            // Enrich stocks with variant data
            const stocksWithVariants =
                await this.enrichStocksWithVariants(rows);

            return {
                total: count,
                pages: Math.ceil(count / limit),
                current_page: Math.max(1, Number.parseInt(page.toString())),
                stocks: stocksWithVariants
            };
        } catch (error) {
            this.logger.error(
                `Error in getStockByLocation: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async adjustStock(
        projectId: string,
        adjustStockDto: AdjustStockDto,
        userId: string
    ): Promise<any> {
        const transaction = await this.sequelize.transaction();

        try {
            this.logger.log(
                `adjustStock called with projectId: ${projectId}, dto: ${JSON.stringify(adjustStockDto)}`
            );

            const {
                variant_id,
                location_id,
                adjustment,
                reason,
                reference_id,
                reference_type,
                reservedQuantity,
                poNumber,
                orderNumber
            } = adjustStockDto;

            this.validateParameters({
                projectId,
                variant_id,
                location_id,
                adjustment
            });

            await this.ensureProjectExists(userId, projectId);

            if (adjustment < 0) {
                throw new BadRequestException(
                    'Adjustment quantity cannot be negative. Use the new quantity value instead.'
                );
            }

            await this.validateLocationExists(location_id, projectId);
            await this.validateVariantExists(variant_id);

            const [stock, created] = await this.stockModel.findOrCreate({
                where: {
                    variantId: variant_id,
                    locationId: location_id,
                    projectId
                },
                defaults: {
                    projectId,
                    userId,
                    variantId: variant_id,
                    locationId: location_id,
                    quantity: adjustment,
                    reservedQuantity
                },
                transaction
            });

            const previousQuantity = created ? 0 : stock.quantity;
            const quantityDifference = adjustment - previousQuantity;

            if (!created) {
                await stock.update(
                    {
                        quantity: adjustment
                    },
                    { transaction }
                );
            }

            const validReferenceTypes = [
                'manual_adjustment',
                'purchase_order',
                'sales_order',
                'return',
                'transfer_in',
                'transfer_out',
                'order_cancel'
            ];

            const actualReferenceType = reference_type || 'manual_adjustment';

            if (!validReferenceTypes.includes(actualReferenceType)) {
                throw new BadRequestException({
                    message: 'Invalid reference type',
                    valid_types: validReferenceTypes
                });
            }

            let movement: StockMovement | null = null;
            if (quantityDifference !== 0) {
                movement = await this.stockMovementsService.create(
                    {
                        projectId,
                        userId,
                        variant_id,
                        quantity: quantityDifference,
                        reference_type: actualReferenceType,
                        reference_id,
                        notes:
                            reason +
                            ` ${actualReferenceType} adjustment from ${actualReferenceType == 'purchase_order' ? ` purchase order. Purchase Order Number ${poNumber}` : ''} ${actualReferenceType == 'sales_order' ? ` sales order. Order Number ${orderNumber}` : ''}  ${actualReferenceType == 'return' ? ` return order. Order Number ${orderNumber}` : ''}`,
                        created_by: userId
                    },
                    transaction
                );
            }

            try {
                const threshold =
                    await this.lowStockAlertsService.getThreshold(variant_id);
                if (adjustment <= threshold) {
                    await this.lowStockAlertsService.createOrUpdateAlert(
                        variant_id,
                        adjustment,
                        projectId
                    );
                }
            } catch (alertError) {
                this.logger.warn(
                    `Failed to check/create low stock alert: ${alertError.message}`
                );
            }

            await transaction.commit();
            await stock.reload();

            return {
                movement_id: movement?.id || null,
                stock: stock.toJSON(),
                quantity_difference: quantityDifference
            };
        } catch (error) {
            await transaction.rollback();
            this.logger.error(
                `Error in adjustStock: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async transferStock(
        projectId: string,
        transferStockDto: TransferStockDto,
        userId: string
    ): Promise<any> {
        const transaction = await this.sequelize.transaction();

        try {
            this.logger.log(
                `transferStock called with projectId: ${projectId}, dto: ${JSON.stringify(transferStockDto)}`
            );

            await this.ensureProjectExists(userId, projectId);

            const {
                variant_id,
                from_location_id,
                to_location_id,
                quantity,
                reason
            } = transferStockDto;

            this.validateParameters({
                projectId,
                variant_id,
                from_location_id,
                to_location_id,
                quantity
            });

            if (from_location_id === to_location_id) {
                throw new BadRequestException(
                    'Source and destination locations must be different'
                );
            }

            if (quantity <= 0) {
                throw new BadRequestException(
                    'Transfer quantity must be greater than zero'
                );
            }

            await this.validateLocationExists(from_location_id, projectId);
            await this.validateLocationExists(to_location_id, projectId);
            await this.validateVariantExists(variant_id);

            const sourceStock = await this.stockModel.findOne({
                where: {
                    variantId: variant_id,
                    locationId: from_location_id,
                    projectId
                },
                transaction
            });

            if (!sourceStock) {
                throw new NotFoundException('Source inventory stock not found');
            }

            const availableQuantity =
                sourceStock.quantity - sourceStock.reservedQuantity;
            if (availableQuantity < quantity) {
                throw new BadRequestException(
                    `Insufficient available quantity for transfer. Available: ${availableQuantity}, Requested: ${quantity}`
                );
            }

            const [destStock, created] = await this.stockModel.findOrCreate({
                where: {
                    variantId: variant_id,
                    locationId: to_location_id,
                    projectId,
                    userId
                },
                defaults: {
                    quantity: 0,
                    reservedQuantity: 0,
                    projectId,
                    variantId: variant_id,
                    locationId: to_location_id
                },
                transaction
            });

            const transferId = this.sequelize.literal(
                'gen_random_uuid()'
            ) as any;

            console.log('transferId', transferId);

            const sourceMovement = await this.stockMovementsService.create(
                {
                    projectId,
                    variant_id,
                    quantity: -quantity,
                    reference_type: 'transfer_out',
                    reference_id: transferId,
                    notes: `Transfer out to location ID ${to_location_id}${reason ? ': ' + reason : ''}`,
                    created_by: userId,
                    userId
                },
                transaction
            );

            const destMovement = await this.stockMovementsService.create(
                {
                    projectId,
                    variant_id,
                    quantity: quantity,
                    reference_type: 'transfer_in',
                    reference_id: transferId,
                    notes: `Transfer in from location ID ${from_location_id}${reason ? ': ' + reason : ''}`,
                    created_by: userId,
                    userId
                },
                transaction
            );

            const newSourceQuantity = sourceStock.quantity - quantity;
            await sourceStock.update(
                { quantity: newSourceQuantity },
                { transaction }
            );

            const newDestQuantity =
                Number(destStock.quantity) + Number(quantity);
            await destStock.update(
                { quantity: newDestQuantity },
                { transaction }
            );

            await transaction.commit();

            try {
                const threshold =
                    await this.lowStockAlertsService.getThreshold(variant_id);
                if (newSourceQuantity <= threshold) {
                    await this.lowStockAlertsService.createOrUpdateAlert(
                        variant_id,
                        newSourceQuantity,
                        projectId
                    );
                }
            } catch (alertError) {
                this.logger.warn(
                    `Failed to check/create low stock alert: ${alertError.message}`
                );
            }

            return {
                message: 'Stock transfer completed successfully',
                transfer_id: transferId,
                movements: {
                    source: sourceMovement.id,
                    destination: destMovement.id
                },
                stock: {
                    source: {
                        location_id: from_location_id,
                        variant_id,
                        quantity: newSourceQuantity,
                        available_quantity:
                            newSourceQuantity - sourceStock.reservedQuantity
                    },
                    destination: {
                        location_id: to_location_id,
                        variant_id,
                        quantity: newDestQuantity,
                        available_quantity:
                            newDestQuantity - destStock.reservedQuantity
                    }
                }
            };
        } catch (error) {
            await transaction.rollback();
            this.logger.error(
                `Error in transferStock: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async getInventorySummary(projectId: string, userId: string): Promise<any> {
        try {
            await this.ensureProjectExists(userId, projectId);

            this.logger.log(
                `getInventorySummary called with projectId: ${projectId}`
            );

            this.validateParameters({ projectId });

            const locationCount = await this.locationModel.count({
                where: { projectId }
            });

            const stockCount = await this.stockModel.count({
                where: { projectId }
            });

            const variantCount = await this.stockModel.count({
                where: { projectId },
                distinct: true,
                col: 'variantId'
            });

            const stockSummary = await this.stockModel.findAll({
                where: { projectId },
                attributes: [
                    [
                        this.sequelize.fn(
                            'SUM',
                            this.sequelize.col('quantity')
                        ),
                        'total_quantity'
                    ],
                    [
                        this.sequelize.fn(
                            'SUM',
                            this.sequelize.col('reservedQuantity')
                        ),
                        'total_reserved'
                    ]
                ],
                raw: true
            });

            const totalQuantity = Number(stockSummary[0]?.total_quantity || 0);
            const totalReserved = Number(stockSummary[0]?.total_reserved || 0);
            const availableQuantity = totalQuantity - totalReserved;

            const lowStockQuery = `
        SELECT COUNT(DISTINCT "variantId") as count
        FROM (
          SELECT 
            is."variantId",
            SUM(is.quantity) as total_quantity,
            COALESCE(lsa.threshold, 5) as threshold
          FROM "InventoryStocks" as is
          LEFT JOIN "LowStockAlerts" as lsa ON is."variantId" = lsa."variantId" AND lsa.active = true
          WHERE is."projectId" = :projectId
          GROUP BY is."variantId", lsa.threshold
          HAVING SUM(is.quantity) <= COALESCE(lsa.threshold, 5)
        ) as low_stock_items
      `;

            const [lowStockResult] = await this.sequelize.query(lowStockQuery, {
                replacements: { projectId },
                type: QueryTypes.SELECT
            });

            const lowStockCount = Number(lowStockResult || 0);

            // Get recent movements without ProductVariant include
            const recentMovements =
                await this.sequelize.models.StockMovement.findAll({
                    where: { projectId },
                    limit: 5,
                    order: [['createdAt', 'DESC']]
                });

            // Enrich movements with variant data
            const enrichedMovements =
                await this.enrichMovementsWithVariants(recentMovements);

            return {
                location_count: locationCount,
                stock_count: stockCount,
                variant_count: variantCount,
                low_stock_count: lowStockCount,
                inventory_totals: {
                    total_quantity: totalQuantity,
                    total_reserved: totalReserved,
                    available_quantity: availableQuantity
                },
                recent_movements: enrichedMovements
            };
        } catch (error) {
            this.logger.error(
                `Error in getInventorySummary: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async getStockLevels(
        projectId: string,
        variantIds: string[],
        userId: string
    ): Promise<any[]> {
        try {
            this.validateParameters({ projectId });

            await this.ensureProjectExists(userId, projectId);

            if (!Array.isArray(variantIds) || variantIds.length === 0) {
                throw new BadRequestException(
                    'Variant IDs array is required and cannot be empty'
                );
            }

            const stocks = await this.stockModel.findAll({
                where: {
                    projectId,
                    variantId: variantIds
                },
                attributes: [
                    'variantId',
                    [
                        this.sequelize.fn(
                            'SUM',
                            this.sequelize.col('quantity')
                        ),
                        'total_quantity'
                    ],
                    [
                        this.sequelize.fn(
                            'SUM',
                            this.sequelize.col('reservedQuantity')
                        ),
                        'total_reserved'
                    ]
                ],
                group: ['variantId'],
                raw: true
            });

            // Fetch variant details for all requested variants
            const variants = await this.fetchVariantDetails(variantIds);

            return stocks.map((stock) => ({
                variant_id: stock.variantId,
                variant: variants[stock.variantId] || null,
                total_quantity: Number(stock.total_quantity || 0),
                total_reserved: Number(stock.total_reserved || 0),
                available_quantity:
                    Number(stock.total_quantity || 0) -
                    Number(stock.total_reserved || 0)
            }));
        } catch (error) {
            this.logger.error(
                `Error in getStockLevels: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async reserveStock(
        projectId: string,
        userId: string,
        variantId: string,
        locationId: string,
        quantity: number,
        reason?: string
    ): Promise<InventoryStock> {
        const transaction = await this.sequelize.transaction();

        try {
            this.validateParameters({
                projectId,
                variantId,
                locationId,
                quantity
            });

            await this.ensureProjectExists(userId, projectId);

            if (quantity <= 0) {
                throw new BadRequestException(
                    'Reserve quantity must be greater than zero'
                );
            }

            await this.validateLocationExists(locationId, projectId);
            await this.validateVariantExists(variantId);

            const stock = await this.stockModel.findOne({
                where: {
                    variantId: variantId,
                    locationId: locationId,
                    projectId
                },
                transaction
            });

            if (!stock) {
                throw new NotFoundException('Stock record not found');
            }

            const availableQuantity = stock.quantity - stock.reservedQuantity;
            if (availableQuantity < quantity) {
                throw new BadRequestException(
                    `Insufficient available quantity to reserve. Available: ${availableQuantity}, Requested: ${quantity}`
                );
            }

            await stock.update(
                {
                    reservedQuantity: stock.reservedQuantity + quantity
                },
                { transaction }
            );

            await transaction.commit();
            await stock.reload();

            this.logger.log(
                `Reserved ${quantity} units of variant ${variantId} at location ${locationId}`
            );

            return stock;
        } catch (error) {
            await transaction.rollback();
            this.logger.error(
                `Error in reserveStock: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async getStockById(stockId: string): Promise<InventoryStock | null> {
        try {
            this.logger.log(`getStockById called with stockId: ${stockId}`);

            if (!stockId) {
                throw new BadRequestException('Stock ID is required');
            }

            const stock = await this.stockModel.findByPk(stockId, {
                include: [
                    {
                        model: InventoryLocation,
                        as: 'location',
                        attributes: ['id', 'name', 'address'],
                        required: false
                    }
                ]
            });

            if (!stock) {
                this.logger.warn(`Stock with ID ${stockId} not found`);
                return null;
            }

            return stock;
        } catch (error) {
            this.logger.error(
                `Error in getStockById: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async reserveStockById(
        stockId: string,
        quantity: number,
        reason?: string
    ): Promise<InventoryStock> {
        try {
            this.logger.log(
                `reserveStockById called with stockId: ${stockId}, quantity: ${quantity}`
            );

            if (!stockId) {
                throw new BadRequestException('Stock ID is required');
            }

            if (quantity <= 0) {
                throw new BadRequestException(
                    'Reserve quantity must be greater than zero'
                );
            }

            const stock = await this.stockModel.findByPk(stockId);

            console.log(
                'stock reservedQuantity before adjustment',
                stock?.reservedQuantity
            );
            console.log('stock quantity to reserve', quantity);

            if (!stock) {
                throw new NotFoundException(
                    `Stock with ID ${stockId} not found`
                );
            }

            const availableQuantity = stock.quantity - stock.reservedQuantity;
            if (availableQuantity < quantity) {
                throw new BadRequestException(
                    `Insufficient available quantity to reserve. Available: ${availableQuantity}, Requested: ${quantity}`
                );
            }

            console.log('stock', stock);

            console.log(
                'reserved ===',
                Number(stock.reservedQuantity) + Number(quantity)
            );

            await stock.update({
                reservedQuantity:
                    Number(stock.reservedQuantity) + Number(quantity)
            });

            await stock.reload();

            this.logger.log(
                `Reserved ${quantity} units for stock ID ${stockId}${reason ? ` (${reason})` : ''}`
            );

            console.log(
                'stock reservedQuantity after adjustment',
                stock.reservedQuantity
            );

            return stock;
        } catch (error) {
            this.logger.error(
                `Error in reserveStockById: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async releaseReservedStock(
        inventoryStockId: string,
        quantity: number,
        reason?: string
    ): Promise<InventoryStock> {
        const transaction = await this.sequelize.transaction();

        this.logger.log(
            `releaseReservedStock called with inventoryStockId: ${inventoryStockId}, quantity: ${quantity}`
        );

        try {
            if (!inventoryStockId) {
                throw new BadRequestException('Stock ID is required');
            }

            if (quantity <= 0) {
                throw new BadRequestException(
                    'Reserve quantity must be greater than zero'
                );
            }

            const stock = await this.stockModel.findByPk(inventoryStockId, {
                transaction
            });

            console.log('stock before release', stock);

            if (!stock) {
                throw new NotFoundException('Stock record not found');
            }

            if (Number(stock.reservedQuantity) < Number(quantity)) {
                throw new BadRequestException(
                    `Cannot release more than reserved quantity. Reserved: ${stock.reservedQuantity}, Requested: ${quantity}`
                );
            }

            await stock.update(
                {
                    reservedQuantity:
                        Number(stock.reservedQuantity) - Number(quantity)
                },
                { transaction }
            );

            console.log('stock after release', stock);

            await transaction.commit();
            await stock.reload();

            this.logger.log(
                `Released ${quantity} reserved units of variant ${stock.variantId} at location ${stock.locationId}`
            );

            return stock;
        } catch (error) {
            await transaction.rollback();
            this.logger.error(
                `Error in releaseReservedStock: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    /**
     * Get available inventory stocks for a variant (with available quantity > 0)
     * Returns stocks sorted by available quantity descending
     */
    async getAvailableStocksForVariant(
        projectId: string,
        userId: string,
        variantId: string
    ): Promise<any[]> {
        try {
            this.logger.log(
                `getAvailableStocksForVariant called with projectId: ${projectId}, variantId: ${variantId}`
            );

            await this.ensureProjectExists(userId, projectId);

            this.validateParameters({ projectId, variantId });
            await this.validateVariantExists(variantId);

            const stocks = await this.stockModel.findAll({
                where: {
                    variantId: variantId,
                    projectId
                },
                include: [
                    {
                        model: InventoryLocation,
                        as: 'location',
                        attributes: ['id', 'name', 'address'],
                        required: false
                    }
                ]
            });

            // Filter stocks with available quantity > 0 and calculate available quantity
            const availableStocks = stocks
                .map((stock) => {
                    const quantity = Number(stock.quantity);
                    const reservedQuantity = Number(stock.reservedQuantity);
                    const availableQuantity = quantity - reservedQuantity;

                    return {
                        ...stock.toJSON(),
                        quantity,
                        reservedQuantity,
                        availableQuantity
                    };
                })
                .filter((stock) => stock.availableQuantity > 0)
                .sort((a, b) => b.availableQuantity - a.availableQuantity); // Sort by available quantity descending

            return availableStocks;
        } catch (error) {
            this.logger.error(
                `Error in getAvailableStocksForVariant: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    /**
     *
     * @param params
     */
    async adjustStockForOrder() {}
}
