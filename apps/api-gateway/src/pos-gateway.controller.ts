import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    ParseUUIDPipe,
    UseGuards,
    Put,
    Inject,
    BadRequestException
} from '@nestjs/common';
import { RpcException, type ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';
import { SyncAllProductMappingsDto } from 'apps/pos-system/src/dto/pos-product-mapping.dto';
import { isUUID } from 'class-validator';

@Controller()
@UseGuards(JwtAuthGuard)
export class PosGatewayController {
    constructor(@Inject('POS_SERVICE') private posClient: ClientProxy) {}
    // ===== POS SYSTEM ENDPOINTS =====

    @Post('pos/systems')
    async createPosSystem(
        @Body() createPosSystemDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = createPosSystemDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.systems.create', {
                createPosSystemDto: dto,
                projectId,
                userId
            })
        );
    }

    @Get('pos/systems')
    async findAllPosSystems(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('activeOnly') activeOnly?: boolean
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.systems.findAll', {
                userId,
                projectId,
                activeOnly
            })
        );
    }

    @Get('pos/systems/:id')
    async findOnePosSystem(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.systems.findOne', {
                id,
                userId,
                projectId
            })
        );
    }

    @Put('pos/systems/:id')
    async updatePosSystem(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updatePosSystemDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = updatePosSystemDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.systems.update', {
                id,
                updatePosSystemDto: dto,
                userId,
                projectId
            })
        );
    }

    @Delete('pos/systems/:id')
    async removePosSystem(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.systems.remove', {
                id,
                userId,
                projectId
            })
        );
    }

    @Patch('pos/systems/:id/toggle-active')
    async toggleActivePosSystem(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.systems.toggleActive', {
                id,
                userId,
                projectId
            })
        );
    }

    // ===== SUBSCRIBER POS CONFIG ENDPOINTS =====

    @Post('pos/subscriber-configs')
    async createSubscriberPosConfig(
        @Body() createDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = createDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.subscriber-configs.create', {
                createDto: dto,
                userId,
                projectId
            })
        );
    }

    @Get('pos/subscriber-configs')
    async findAllSubscriberPosConfigs(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('subscriberId') subscriberId?: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.subscriber-configs.findAll', {
                userId,
                projectId,
                subscriberId
            })
        );
    }

    @Get('pos/subscriber-configs/:id')
    async findOneSubscriberPosConfig(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.subscriber-configs.findOne', {
                id,
                userId,
                projectId
            })
        );
    }

    @Put('pos/subscriber-configs/:id')
    async updateSubscriberPosConfig(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = updateDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.subscriber-configs.update', {
                id,
                updateDto: dto,
                userId,
                projectId
            })
        );
    }

    @Delete('pos/subscriber-configs/:id')
    async removeSubscriberPosConfig(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.subscriber-configs.remove', {
                id,
                userId,
                projectId
            })
        );
    }

    @Patch('pos/subscriber-configs/:id/update-last-sync')
    async updateLastSync(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.subscriber-configs.updateLastSync', {
                id,
                userId,
                projectId
            })
        );
    }

    // ===== PRODUCT MAPPING ENDPOINTS =====
    // ===== PRODUCT MAPPING ENDPOINTS =====
    @Post('pos/product-mappings')
    async createProductMapping(
        @Body() createDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = createDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.product-mappings.create', {
                createDto: dto,
                userId,
                projectId
            })
        );
    }

    @Get('pos/product-mappings')
    async findAllProductMappings(
        @UserId() userId: string,
        @Query('projectId', ParseUUIDPipe) projectId: string,
        @Query('subscriberPosConfigId') subscriberPosConfigId?: string
    ) {
        // Validate subscriberPosConfigId if provided
        if (subscriberPosConfigId && !isUUID(subscriberPosConfigId)) {
            throw new BadRequestException(
                'Invalid subscriberPosConfigId: must be a valid UUID'
            );
        }

        return await firstValueFrom(
            this.posClient.send('pos.product-mappings.findAll', {
                userId,
                projectId,
                subscriberPosConfigId
            })
        );
    }

    @Get('pos/product-mappings/:id')
    async findOneProductMapping(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId', ParseUUIDPipe) projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.product-mappings.findOne', {
                id,
                userId,
                projectId
            })
        );
    }

    @Put('pos/product-mappings/sync')
    async syncAllProductMappings(
        @UserId() userId: string,
        @Query('projectId', ParseUUIDPipe) projectId: string,
        @Query('subscriberPosConfigId') subscriberPosConfigIdRaw?: string
    ) {
        if (!userId || !isUUID(userId)) {
            throw new BadRequestException(
                'Invalid user ID: must be a valid UUID'
            );
        }

        let subscriberPosConfigId: string | undefined = undefined;
        if (subscriberPosConfigIdRaw) {
            if (!isUUID(subscriberPosConfigIdRaw)) {
                throw new BadRequestException(
                    'Invalid subscriberPosConfigId: must be a valid UUID'
                );
            }
            subscriberPosConfigId = subscriberPosConfigIdRaw;
        }

        const payload = {
            userId,
            projectId,
            subscriberPosConfigId
        };

        console.log('Sending payload to posClient:', payload);

        return await firstValueFrom(
            this.posClient.send('pos.product-mappings.syncAll', payload)
        );
    }

    @Put('pos/product-mappings/:id/sync')
    async updateProductMappingLastSync(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId', ParseUUIDPipe) projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.product-mappings.updateLastSync', {
                id,
                userId,
                projectId
            })
        );
    }

    @Put('pos/product-mappings/:id')
    async updateProductMapping(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = updateDto as any;

        if (!projectId || !isUUID(projectId)) {
            throw new BadRequestException(
                'Invalid projectId: must be a valid UUID'
            );
        }

        return await firstValueFrom(
            this.posClient.send('pos.product-mappings.update', {
                id,
                updateDto: dto,
                userId,
                projectId
            })
        );
    }

    @Delete('pos/product-mappings/:id')
    async removeProductMapping(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId', ParseUUIDPipe) projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.product-mappings.remove', {
                id,
                userId,
                projectId
            })
        );
    }

    @Get('pos/product-mappings/by-pos-product/:posProductId')
    async findByPosProductId(
        @Param('posProductId') posProductId: string,
        @Query('subscriberPosConfigId', ParseUUIDPipe)
        subscriberPosConfigId: string,
        @UserId() userId: string,
        @Query('projectId', ParseUUIDPipe) projectId: string
    ) {
        if (!posProductId || posProductId.trim() === '') {
            throw new BadRequestException('posProductId is required');
        }

        return await firstValueFrom(
            this.posClient.send('pos.product-mappings.findByPosProductId', {
                posProductId,
                subscriberPosConfigId,
                userId,
                projectId
            })
        );
    }

    // ===== INVENTORY SYNC ENDPOINTS =====

    @Post('pos/inventory-syncs')
    async createInventorySync(
        @Body() createDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = createDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.inventory-syncs.create', {
                createDto: dto,
                userId,
                projectId
            })
        );
    }

    @Get('pos/inventory-syncs')
    async findAllInventorySyncs(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('subscriberPosConfigId') subscriberPosConfigId?: string,
        @Query('syncDirection') syncDirection?: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.inventory-syncs.findAll', {
                userId,
                projectId,
                subscriberPosConfigId,
                syncDirection
            })
        );
    }

    @Get('pos/inventory-syncs/:id')
    async findOneInventorySync(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.inventory-syncs.findOne', {
                id,
                userId,
                projectId
            })
        );
    }

    @Put('pos/inventory-syncs/:id')
    async updateInventorySync(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = updateDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.inventory-syncs.update', {
                id,
                updateDto: dto,
                userId,
                projectId
            })
        );
    }

    @Delete('pos/inventory-syncs/:id')
    async removeInventorySync(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.inventory-syncs.remove', {
                id,
                userId,
                projectId
            })
        );
    }

    @Patch('pos/inventory-syncs/:id/mark-completed')
    async markInventorySyncCompleted(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { newQuantity?: number; projectId: string },
        @UserId() userId: string
    ) {
        const { projectId, ...data } = body;
        return await firstValueFrom(
            this.posClient.send('pos.inventory-syncs.markAsCompleted', {
                id,
                userId,
                projectId,
                newQuantity: data.newQuantity
            })
        );
    }

    @Patch('pos/inventory-syncs/:id/mark-failed')
    async markInventorySyncFailed(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { errorMessage: string; projectId: string },
        @UserId() userId: string
    ) {
        const { projectId, ...data } = body;
        return await firstValueFrom(
            this.posClient.send('pos.inventory-syncs.markAsFailed', {
                id,
                userId,
                projectId,
                errorMessage: data.errorMessage
            })
        );
    }

    // ===== ORDER SYNC ENDPOINTS =====

    @Post('pos/order-syncs')
    async createOrderSync(@Body() createDto: any, @UserId() userId: string) {
        const { projectId, ...dto } = createDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.order-syncs.create', {
                createDto: dto,
                userId,
                projectId
            })
        );
    }

    @Get('pos/order-syncs')
    async findAllOrderSyncs(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('subscriberPosConfigId') subscriberPosConfigId?: string,
        @Query('syncDirection') syncDirection?: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.order-syncs.findAll', {
                userId,
                projectId,
                subscriberPosConfigId,
                syncDirection
            })
        );
    }

    @Get('pos/order-syncs/:id')
    async findOneOrderSync(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.order-syncs.findOne', {
                id,
                userId,
                projectId
            })
        );
    }

    @Put('pos/order-syncs/:id')
    async updateOrderSync(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = updateDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.order-syncs.update', {
                id,
                updateDto: dto,
                userId,
                projectId
            })
        );
    }

    @Delete('pos/order-syncs/:id')
    async removeOrderSync(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.order-syncs.remove', {
                id,
                userId,
                projectId
            })
        );
    }

    @Patch('pos/order-syncs/:id/mark-completed')
    async markOrderSyncCompleted(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { syncData?: any; projectId: string },
        @UserId() userId: string
    ) {
        const { projectId, ...data } = body;
        return await firstValueFrom(
            this.posClient.send('pos.order-syncs.markAsCompleted', {
                id,
                userId,
                projectId,
                syncData: data.syncData
            })
        );
    }

    @Patch('pos/order-syncs/:id/mark-failed')
    async markOrderSyncFailed(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { errorMessage: string; projectId: string },
        @UserId() userId: string
    ) {
        const { projectId, ...data } = body;
        return await firstValueFrom(
            this.posClient.send('pos.order-syncs.markAsFailed', {
                id,
                userId,
                projectId,
                errorMessage: data.errorMessage
            })
        );
    }

    // ===== SYNC TASK ENDPOINTS =====

    @Post('pos/sync-tasks')
    async createSyncTask(@Body() createDto: any, @UserId() userId: string) {
        const { projectId, ...dto } = createDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.sync-tasks.create', {
                createDto: dto,
                userId,
                projectId
            })
        );
    }

    @Get('pos/sync-tasks')
    async findAllSyncTasks(
        @UserId() userId: string,
        @Query('projectId') projectId: string,
        @Query('subscriberPosConfigId') subscriberPosConfigId?: string,
        @Query('taskType') taskType?: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.sync-tasks.findAll', {
                userId,
                projectId,
                subscriberPosConfigId,
                taskType
            })
        );
    }

    @Get('pos/sync-tasks/:id')
    async findOneSyncTask(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.sync-tasks.findOne', {
                id,
                userId,
                projectId
            })
        );
    }

    @Put('pos/sync-tasks/:id')
    async updateSyncTask(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateDto: any,
        @UserId() userId: string
    ) {
        const { projectId, ...dto } = updateDto as any;
        return await firstValueFrom(
            this.posClient.send('pos.sync-tasks.update', {
                id,
                updateDto: dto,
                userId,
                projectId
            })
        );
    }

    @Delete('pos/sync-tasks/:id')
    async removeSyncTask(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.sync-tasks.remove', {
                id,
                userId,
                projectId
            })
        );
    }

    @Patch('pos/sync-tasks/:id/start')
    async startSyncTask(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string,
        @Query('projectId') projectId: string
    ) {
        return await firstValueFrom(
            this.posClient.send('pos.sync-tasks.start', {
                id,
                userId,
                projectId
            })
        );
    }

    @Patch('pos/sync-tasks/:id/complete')
    async completeSyncTask(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { resultSummary?: any; projectId: string },
        @UserId() userId: string
    ) {
        const { projectId, ...data } = body;
        return await firstValueFrom(
            this.posClient.send('pos.sync-tasks.complete', {
                id,
                userId,
                projectId,
                resultSummary: data.resultSummary
            })
        );
    }

    @Patch('pos/sync-tasks/:id/fail')
    async failSyncTask(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { errorDetails: string; projectId: string },
        @UserId() userId: string
    ) {
        const { projectId, ...data } = body;
        return await firstValueFrom(
            this.posClient.send('pos.sync-tasks.fail', {
                id,
                userId,
                projectId,
                errorDetails: data.errorDetails
            })
        );
    }

    @Patch('pos/sync-tasks/:id/update-progress')
    async updateSyncTaskProgress(
        @Param('id', ParseUUIDPipe) id: string,
        @Body()
        body: {
            processed: number;
            succeeded: number;
            failed: number;
            projectId: string;
        },
        @UserId() userId: string
    ) {
        const { projectId, ...data } = body;
        return await firstValueFrom(
            this.posClient.send('pos.sync-tasks.updateProgress', {
                id,
                userId,
                projectId,
                processed: data.processed,
                succeeded: data.succeeded,
                failed: data.failed
            })
        );
    }
}
