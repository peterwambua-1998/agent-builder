import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    UseGuards,
    Inject,
    ParseUUIDPipe,
    Put
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';
import { firstValueFrom } from 'rxjs';

@Controller('inventory')
@UseGuards(JwtAuthGuard)
export class InventoryGatewayController {
    constructor(
        @Inject('INVENTORY_SERVICE') private inventoryClient: ClientProxy
    ) {}

    // ===== INVENTORY STOCK ENDPOINTS =====
    @Post('stock/:projectId')
    async createOrUpdateStock(
        @Body() stockData: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            data: stockData,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'crm.inventory.createOrUpdateStock',
                payload
            )
        );
    }

    @Get('stock/variant/:projectId/:variantId')
    async getStockByVariant(
        @Param('variantId', ParseUUIDPipe) variantId: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {


        const payload = {
            projectId,
            variantId,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'crm.inventory.getStockByVariant',
                payload
            )
        );
    }

    @Get('stock/location/:projectId/:locationId')
    async getStockByLocation(
        @Param('locationId', ParseUUIDPipe) locationId: string,
        @Param('projectId') projectId: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @UserId() userId?: string
    ) {
        const payload = {
            projectId,
            params: { locationId },
            query: {
                page: page ? Number(page) : undefined,
                limit: limit ? Number(limit) : undefined
            },
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'crm.inventory.getStockByLocation',
                payload
            )
        );
    }

    @Post('stock/adjust/:projectId')
    async adjustStock(
        @Body() adjustData: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            data: adjustData,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.adjustStock', payload)
        );
    }

    @Post('stock/transfer/:projectId')
    async transferStock(
        @Body() transferData: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            userId,
            data: transferData
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.transferStock', payload)
        );
    }

    @Get('summary/:projectId')
    async getInventorySummary(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'crm.inventory.getInventorySummary',
                payload
            )
        );
    }

    // ===== LOCATION ENDPOINTS =====
    @Post('locations/:projectId')
    async createLocation(
        @Body() locationData: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            data: locationData,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.createLocation', payload)
        );
    }

    @Get('locations/:projectId')
    async findAllLocations(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.findAllLocations', payload)
        );
    }

    @Get('locations/:projectId/:id')
    async findOneLocation(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            params: { id },
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.findOneLocation', payload)
        );
    }

    @Put('locations/:projectId/:id')
    async updateLocation(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateData: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            params: { id },
            data: updateData,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.updateLocation', payload)
        );
    }

    @Delete('locations/:projectId/:id')
    async removeLocation(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            params: { id },
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.removeLocation', payload)
        );
    }

    // ===== STOCK MOVEMENTS ENDPOINTS =====
    @Get('movements/:projectId')
    async findAllStockMovements(
        @Param('projectId') projectId: string,
        @Query('variant_id') variantId?: string,
        @Query('reference_type') referenceType?: string,
        @Query('start_date') startDate?: string,
        @Query('end_date') endDate?: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @UserId() userId?: string
    ) {
        const query: any = {};

        if (variantId) query.variant_id = variantId;
        if (referenceType) query.reference_type = referenceType;
        if (startDate) query.start_date = startDate;
        if (endDate) query.end_date = endDate;
        if (page) query.page = Number(page);
        if (limit) query.limit = Number(limit);

        const payload = {
            projectId,
            query,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'crm.inventory.findAllStockMovements',
                payload
            )
        );
    }

    // ===== LOW STOCK ALERTS ENDPOINTS =====
    @Post('low-stock-alerts/:projectId')
    async createAlert(
        @Body() alertData: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            data: alertData,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.createAlert', payload)
        );
    }

    @Get('low-stock-alerts/:projectId')
    async findAllAlerts(
        @Param('projectId') projectId: string,
        @Query('active_only') activeOnly?: string,
        @Query('resolved') resolved?: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @UserId() userId?: string
    ) {
        const query: any = {};

        if (activeOnly !== undefined) {
            query.active_only = activeOnly === 'true';
        }
        if (resolved !== undefined) {
            query.resolved = resolved === 'true';
        }
        if (page) query.page = Number(page);
        if (limit) query.limit = Number(limit);

        const payload = {
            projectId,
            query,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.findAllAlerts', payload)
        );
    }

    @Put('low-stock-alerts/:projectId/:id')
    async updateAlert(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateData: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            params: { id },
            data: updateData,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.updateAlert', payload)
        );
    }

    @Delete('low-stock-alerts/:projectId/:id')
    async removeAlert(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            params: { id },
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('crm.inventory.removeAlert', payload)
        );
    }

    // ===== PURCHASE ORDERS ENDPOINTS =====

    @Post('purchase-orders/:projectId')
    async createPurchaseOrder(
        @Body() createPurchaseOrderDto: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            ...createPurchaseOrderDto,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.purchaseOrders.create',
                payload
            )
        );
    }

    @Get('purchase-orders/:projectId')
    async getAllPurchaseOrders(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.purchaseOrders.findAll',
                payload
            )
        );
    }

    @Get('purchase-orders/:projectId/:id')
    async getPurchaseOrder(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { id, projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.purchaseOrders.findOne',
                payload
            )
        );
    }

    @Put('purchase-orders/:projectId/:id')
    async updatePurchaseOrder(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @Body() updatePurchaseOrderDto: any,
        @UserId() userId: string
    ) {
        const payload = {
            id,
            projectId,
            ...updatePurchaseOrderDto,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.purchaseOrders.update',
                payload
            )
        );
    }

    @Post('purchase-orders/:projectId/:id/approve')
    async approvePurchaseOrder(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @Body() approvalData: { approver_id: string; comments?: string },
        @UserId() userId: string
    ) {
        const payload = {
            id,
            projectId,
            approver_id: approvalData.approver_id,
            comments: approvalData.comments,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.purchaseOrders.approve',
                payload
            )
        );
    }

    @Post('purchase-orders/:projectId/:id/reject')
    async rejectPurchaseOrder(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @Body() rejectionData: { approver_id: string; comments: string },
        @UserId() userId: string
    ) {
        const payload = {
            id,
            projectId,
            approver_id: rejectionData.approver_id,
            comments: rejectionData.comments,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.purchaseOrders.reject',
                payload
            )
        );
    }

    // ===== RECEIPTS ENDPOINTS =====

    @Post('receipts/:projectId')
    async createReceipt(
        @Body() createReceiptDto: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            ...createReceiptDto,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('smartpurchase.receipts.create', payload)
        );
    }

    @Get('receipts/:projectId')
    async getAllReceipts(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send('smartpurchase.receipts.findAll', payload)
        );
    }

    @Get('receipts/:projectId/:id')
    async getReceipt(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { id, projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send('smartpurchase.receipts.findOne', payload)
        );
    }

    @Get('purchase-orders/:projectId/:poId/receipts')
    async getReceiptsByPurchaseOrder(
        @Param('poId', ParseUUIDPipe) po_id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { po_id, projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.receipts.findByPO',
                payload
            )
        );
    }

    // ===== SUGGESTIONS ENDPOINTS =====

    @Post('suggestions/:projectId')
    async createSuggestion(
        @Body() createSuggestionDto: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            ...createSuggestionDto,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.create',
                payload
            )
        );
    }

    @Get('suggestions/:projectId')
    async getAllSuggestions(
        @Param('projectId') projectId: string,
        @Query('urgency') urgency?: string,
        @Query('product_id') product_id?: number,
        @Query('variant_id') variant_id?: number,
        @Query('supplier_id') supplier_id?: number,
        @UserId() userId?: string
    ) {
        const payload = {
            projectId,
            urgency,
            product_id,
            variant_id,
            supplier_id,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.findAll',
                payload
            )
        );
    }

    @Get('suggestions/:projectId/critical')
    async getCriticalSuggestions(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.findCritical',
                payload
            )
        );
    }

    @Get('suggestions/:projectId/approaching-stockout')
    async getApproachingStockoutSuggestions(
        @Param('projectId') projectId: string,
        @Query('days') days?: number,
        @UserId() userId?: string
    ) {
        const payload = { projectId, days, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.findApproachingStockout',
                payload
            )
        );
    }

    @Get('suggestions/:projectId/urgency/:urgencyLevel')
    async getSuggestionsByUrgency(
        @Param('projectId') projectId: string,
        @Param('urgencyLevel') urgency_level: string,
        @UserId() userId: string
    ) {
        const payload = { projectId, urgency_level, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.findByUrgency',
                payload
            )
        );
    }

    @Get('suggestions/:projectId/product/:productId')
    async getSuggestionsByProduct(
        @Param('projectId') projectId: string,
        @Param('productId') product_id: string,
        @UserId() userId: string
    ) {
        const payload = { projectId, product_id, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.findByProduct',
                payload
            )
        );
    }

    @Get('suggestions/:projectId/variant/:variantId')
    async getSuggestionsByVariant(
        @Param('projectId') projectId: string,
        @Param('variantId') variant_id: string,
        @UserId() userId: string
    ) {
        const payload = { projectId, variant_id, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.findByVariant',
                payload
            )
        );
    }

    @Get('suggestions/:projectId/supplier/:supplierId')
    async getSuggestionsBySupplier(
        @Param('projectId') projectId: string,
        @Param('supplierId') supplier_id: string,
        @UserId() userId: string
    ) {
        const payload = { projectId, supplier_id, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.findBySupplier',
                payload
            )
        );
    }

    @Get('suggestions/:projectId/:id')
    async getSuggestion(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { id, projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.findOne',
                payload
            )
        );
    }

    @Put('suggestions/:projectId/:id')
    async updateSuggestion(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @Body() updateSuggestionDto: any,
        @UserId() userId: string
    ) {
        const payload = {
            id,
            projectId,
            ...updateSuggestionDto,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.update',
                payload
            )
        );
    }

    @Patch('suggestions/:projectId/:id/urgency')
    async updateSuggestionUrgency(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @Body() urgencyData: { urgency_level: string },
        @UserId() userId: string
    ) {
        const payload = {
            id,
            projectId,
            urgency_level: urgencyData.urgency_level,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.updateUrgency',
                payload
            )
        );
    }

    @Patch('suggestions/:projectId/:id/stock')
    async updateSuggestionStock(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @Body()
        stockData: {
            current_stock?: number;
            avg_daily_sales?: number;
            days_to_stockout?: number;
        },
        @UserId() userId: string
    ) {
        const payload = {
            id,
            projectId,
            ...stockData,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.updateStock',
                payload
            )
        );
    }

    @Delete('suggestions/:projectId/:id')
    async deleteSuggestion(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { id, projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.delete',
                payload
            )
        );
    }

    @Delete('suggestions/:projectId')
    async deleteMultipleSuggestions(
        @Param('projectId') projectId: string,
        @Body() deleteData: { ids: number[] },
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            ids: deleteData.ids,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.deleteMultiple',
                payload
            )
        );
    }

    @Post('suggestions/:projectId/generate')
    async generateSuggestions(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suggestions.generate',
                payload
            )
        );
    }

    // ===== SUPPLIERS ENDPOINTS =====

    @Post('suppliers/:projectId')
    async createSupplier(
        @Body() createSupplierDto: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            ...createSupplierDto,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('smartpurchase.suppliers.create', payload)
        );
    }

    @Get('suppliers/:projectId')
    async getAllSuppliers(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suppliers.findAll',
                payload
            )
        );
    }

    @Get('suppliers/:projectId/:id')
    async getSupplier(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { id, projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suppliers.findOne',
                payload
            )
        );
    }

    @Put('suppliers/:projectId/:id')
    async updateSupplier(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @Body() updateSupplierDto: any,
        @UserId() userId: string
    ) {
        const payload = {
            id,
            projectId,
            ...updateSupplierDto,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('smartpurchase.suppliers.update', payload)
        );
    }

    @Delete('suppliers/:projectId/:id')
    async deleteSupplier(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { id, projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send('smartpurchase.suppliers.delete', payload)
        );
    }

    @Post('suppliers/:projectId/product-mappings')
    async addProductSupplier(
        @Body() createProductSupplierDto: any,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            ...createProductSupplierDto,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suppliers.addProductSupplier',
                payload
            )
        );
    }

    @Get('suppliers/:projectId/product/:productId')
    async getProductSuppliers(
        @Param('productId') product_id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { product_id, projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suppliers.getProductSuppliers',
                payload
            )
        );
    }

    @Get('suppliers/:projectId/products/all')
    async getAllProductSuppliers(
        @Param('projectId') projectId: string,
        @UserId() userId: string,
        @Query('supplier_id') supplier_id?: string
    ) {
        const payload = {
            projectId,
            userId,
            supplier_id
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suppliers.getAllProductSuppliers',
                payload
            )
        );
    }

    @Put('suppliers/:projectId/products/:id')
    async updateProductSupplier(
        @Param('projectId') projectId: string,
        @Param('id') id: string,
        @Body() updateProductSupplierDto: any,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            userId,
            id,
            updateData: updateProductSupplierDto
        };

        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suppliers.updateProductSupplier',
                payload
            )
        );
    }

    @Delete('suppliers/:projectId/products/:id')
    async deleteProductSupplier(
        @Param('projectId') projectId: string,
        @Param('id') id: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            userId,
            id
        };

        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.suppliers.deleteProductSupplier',
                payload
            )
        );
    }

    // ===== TASKS ENDPOINTS =====

    @Get('tasks/:projectId')
    async getAllTasks(
        @Param('projectId') projectId: string,
        @Query('type') type?: string,
        @Query('status') status?: string,
        @UserId() userId?: string
    ) {
        const payload = { projectId, type, status, userId };
        return await firstValueFrom(
            this.inventoryClient.send('smartpurchase.tasks.findAll', payload)
        );
    }

    @Post('tasks/:projectId')
    async createTask(
        @Body()
        createTaskDto: {
            task_type: string;
            parameters?: any;
            scheduled_at?: string;
        },
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = {
            projectId,
            ...createTaskDto,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send('smartpurchase.tasks.create', payload)
        );
    }

    @Get('tasks/:projectId/:id')
    async getTask(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        const payload = { id, projectId, userId };
        return await firstValueFrom(
            this.inventoryClient.send('smartpurchase.tasks.findOne', payload)
        );
    }

    @Patch('tasks/:projectId/:id/status')
    async updateTaskStatus(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('projectId') projectId: string,
        @Body() statusData: { status: string },
        @UserId() userId: string
    ) {
        const payload = {
            id,
            projectId,
            status: statusData.status,
            userId
        };
        return await firstValueFrom(
            this.inventoryClient.send(
                'smartpurchase.tasks.updateStatus',
                payload
            )
        );
    }
}
