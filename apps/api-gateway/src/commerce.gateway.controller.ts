import {
    Controller,
    Get,
    Post,
    Delete,
    Body,
    Param,
    Query,
    Inject,
    UseGuards,
    Put
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { UserId } from './decorators/user.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { SyncOrdersDto } from 'apps/commerce/src/orders/dto/sync-orders.dto';

@Controller('commerce')
@UseGuards(JwtAuthGuard)
export class CommerceGatewayController {
    constructor(
        @Inject('COMMERCE_SERVICE') private ecommerceClient: ClientProxy
    ) {}

    @Get()
    async findAll(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.integrations.findAll', {
                userId,
                projectId
            })
        );
    }

    @Post()
    async create(@UserId() userId: string, @Body() createIntegrationDto: any) {
        const { projectId, ...data } = createIntegrationDto;
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.integrations.create', {
                userId,
                projectId,
                data
            })
        );
    }

    @Post('test-connection')
    async testConnection(
        @UserId() userId: string,
        @Body() body: { projectId: string; platform: string; credentials: any }
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.integrations.testConnection', {
                userId,
                projectId: body.projectId,
                platform: body.platform,
                credentials: body.credentials
            })
        );
    }

    @Get(':id/sync-status')
    async getSyncStatus(@Param('id') integrationId: string) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.integrations.getSyncStatus', {
                integrationId
            })
        );
    }

    @Post(':id/sync')
    async triggerManualSync(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') integrationId: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send(
                'ecommerce.integrations.triggerManualSync',
                {
                    userId,
                    projectId,
                    integrationId
                }
            )
        );
    }

    @Post(':id/pause')
    async pauseSync(@Param('id') integrationId: string) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.integrations.pauseSync', {
                integrationId
            })
        );
    }

    @Post(':id/resume')
    async resumeSync(@Param('id') integrationId: string) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.integrations.resumeSync', {
                integrationId
            })
        );
    }

    @Delete(':id')
    async delete(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') id: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.integrations.delete', {
                userId,
                projectId,
                id
            })
        );
    }

    //---PRODUCTS ---\\
    @Get('products')
    async findAllProducts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('search') search?: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.products.findAll', {
                userId,
                projectId,
                search
            })
        );
    }

    @Get('products/sync-logs')
    async getSyncLogs(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('platform') platform?: string,
        @Query('entityType') entityType?: string,
        @Query('status') status?: string,
        @Query('entityId') entityId?: string,
        @Query('limit') limit?: number,
        @Query('offset') offset?: number
    ) {
        const filters = {
            platform,
            entityType,
            status,
            entityId,
            limit,
            offset
        };

        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.products.syncLogs', {
                userId,
                projectId,
                filters
            })
        );
    }
    @Get('products/:id')
    async findOneProducts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') id: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.products.findOne', {
                userId,
                projectId,
                id
            })
        );
    }

    @Post('products')
    async createProducts(@UserId() userId: string, @Body() body: any) {
        const { projectId, ...data } = body;
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.products.create', {
                userId,
                projectId,
                data
            })
        );
    }

    @Put('products/:id')
    async updateProducts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') id: string,
        @Body() data: any
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.products.update', {
                userId,
                projectId,
                id,
                data
            })
        );
    }

    @Delete('products/:id')
    async deleteProducts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') id: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.products.delete', {
                userId,
                projectId,
                id
            })
        );
    }

    @Post('products/sync')
    async syncProducts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('platforms') platforms: string
    ) {
        const platformList = platforms.split(',').map((p) => p.trim());
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.products.sync', {
                userId,
                projectId,
                platforms: platformList
            })
        );
    }

    @Post('products/:id/push')
    async pushProducts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') productId: string,
        @Body('platforms') platforms: string[]
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.products.push', {
                userId,
                projectId,
                productId,
                platforms
            })
        );
    }

    @Post('products/bulk-push')
    async bulkPush(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body() data: any
    ) {
        console.log('[HTTP] bulkPush request received:', {
            userId,
            projectId,
            data
        });
        try {
            const result = await firstValueFrom(
                this.ecommerceClient.send('ecommerce.products.bulkPush', {
                    userId,
                    projectId,
                    data
                })
            );
            console.log('[HTTP] bulkPush response:', result);
            return result;
        } catch (error) {
            console.error('[HTTP] bulkPush failed:', error);
            throw error;
        }
    }

    // --- ORDERS --- \\
    @Get('orders')
    async findAllOrders(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query() filters?: any
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.orders.findAll', {
                userId,
                projectId,
                filters
            })
        );
    }

    @Get('orders/:id')
    async findOneOrder(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') id: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.orders.findOne', {
                userId,
                projectId,
                id
            })
        );
    }

    @Post('orders/sync')
    async syncOrders(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body() data: SyncOrdersDto
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.orders.sync', {
                userId,
                projectId,
                data
            })
        );
    }

    @Put('orders/:id/status')
    async updateOrderStatus(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') id: string,
        @Body('status') status: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.orders.updateStatus', {
                userId,
                projectId,
                id,
                status
            })
        );
    }

    @Get('orders/statistics')
    async getOrderStatistics(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.orders.statistics', {
                userId,
                projectId
            })
        );
    }

    // ---------------- INVENTORY ---------------- \\

    @Get('inventory')
    async findAllInventory(
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.inventory.findAll', {
                userId,
                projectId
            })
        );
    }

    @Post('inventory/adjust')
    async adjustStock(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body() data: any
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.inventory.adjustStock', {
                userId,
                projectId,
                data
            })
        );
    }

    @Post('inventory/bulk-adjust')
    async bulkAdjustStock(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body('adjustments') adjustments: any[]
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.inventory.bulkAdjust', {
                userId,
                projectId,
                adjustments
            })
        );
    }

    @Get('inventory/:productId/history')
    async getInventoryHistory(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('productId') productId: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.inventory.getHistory', {
                userId,
                projectId,
                productId
            })
        );
    }

    @Post('inventory/sync')
    async syncInventoryFromPlatform(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body('platform') platform: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.inventory.syncFromPlatform', {
                userId,
                projectId,
                platform
            })
        );
    }

    @Post('inventory/push')
    async pushInventoryToPlatform(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body('platform') platform: string,
        @Body('productId') productId: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.inventory.pushToPlatform', {
                userId,
                projectId,
                platform,
                productId
            })
        );
    }

    @Post('inventory/bulk-sync')
    async bulkSyncInventory(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body('platforms') platforms: string[]
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.inventory.bulkSync', {
                userId,
                projectId,
                platforms
            })
        );
    }

    // --- ABANDONED CARTS --- \\
    @Get('abandoned-carts')
    async findAllAbandonedCarts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('platform') platform?: string,
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string,
        @Query('minValue') minValue?: number,
        @Query('hasEmail') hasEmail?: boolean
    ) {
        const filters = { platform, startDate, endDate, minValue, hasEmail };
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.abandonedCart.findAll', {
                userId,
                projectId,
                filters
            })
        );
    }

    @Get('abandoned-carts/:id')
    async findOneAbandonedCart(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') cartId: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.abandonedCart.findOne', {
                userId,
                projectId,
                cartId
            })
        );
    }

    @Post('abandoned-carts/sync')
    async syncAbandonedCartsFromPlatform(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body('platform') platform: string,
        @Body('options') options?: { startDate?: string; endDate?: string }
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send(
                'ecommerce.abandonedCart.syncFromPlatform',
                {
                    userId,
                    projectId,
                    platform,
                    options
                }
            )
        );
    }

    @Post('abandoned-carts/bulk-sync')
    async bulkSyncAbandonedCarts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Body('platforms') platforms: string[]
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.abandonedCart.bulkSync', {
                userId,
                projectId,
                platforms
            })
        );
    }

    @Get('abandoned-carts/stats')
    async getAbandonedCartStats(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('platform') platform?: string,
        @Query('days') days?: number
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send('ecommerce.abandonedCart.getStats', {
                userId,
                projectId,
                platform,
                days
            })
        );
    }

    @Get('abandoned-carts/:platform/stats')
    async getPlatformAbandonedCartStats(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('platform') platform: string,
        @Query('days') days?: number
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send(
                'ecommerce.abandonedCart.getPlatformStats',
                {
                    userId,
                    projectId,
                    platform,
                    days
                }
            )
        );
    }

    @Post('abandoned-carts/:id/send-recovery')
    async sendAbandonedCartRecoveryEmail(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') cartId: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send(
                'ecommerce.abandonedCart.sendRecoveryEmail',
                {
                    userId,
                    projectId,
                    cartId
                }
            )
        );
    }

    @Post('abandoned-carts/:id/recovered')
    async markAbandonedCartAsRecovered(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Param('id') cartId: string
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send(
                'ecommerce.abandonedCart.markAsRecovered',
                {
                    userId,
                    projectId,
                    cartId
                }
            )
        );
    }

    @Delete('abandoned-carts/cleanup')
    async cleanupOldAbandonedCarts(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('daysOld') daysOld?: number
    ) {
        return await firstValueFrom(
            this.ecommerceClient.send(
                'ecommerce.abandonedCart.cleanupOldCarts',
                {
                    userId,
                    projectId,
                    daysOld
                }
            )
        );
    }
}
