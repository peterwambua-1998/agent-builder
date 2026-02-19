import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { IntegrationsService } from './integrations.service';
import { SyncSchedulerService } from '../sync/sync-scheduler.service';

@Controller()
export class IntegrationsController {
    constructor(
        private readonly integrationsService: IntegrationsService,
        private readonly syncSchedulerService: SyncSchedulerService
    ) {}

    @MessagePattern('ecommerce.integrations.findAll')
    async findAll(payload: { userId: string; projectId: string }) {
        return this.integrationsService.findAll(
            payload.userId,
            payload.projectId
        );
    }

    @MessagePattern('ecommerce.integrations.create')
    async create(payload: { userId: string; projectId: string; data: any }) {
        return this.integrationsService.create(
            payload.userId,
            payload.projectId,
            payload.data
        );
    }

    @MessagePattern('ecommerce.integrations.testConnection')
    async testConnection(payload: {
        userId: string;
        projectId: string;
        platform: string;
        credentials: any;
    }) {
        return this.integrationsService.testConnection(
            payload.userId,
            payload.projectId,
            payload.platform,
            payload.credentials
        );
    }

    @MessagePattern('ecommerce.integrations.delete')
    async delete(payload: { userId: string; projectId: string; id: string }) {
        return this.integrationsService.delete(
            payload.userId,
            payload.projectId,
            payload.id
        );
    }

    @MessagePattern('ecommerce.integrations.getSyncStatus')
    async getSyncStatus(payload: { integrationId: string }) {
        return this.syncSchedulerService.getSyncStatus(payload.integrationId);
    }

    @MessagePattern('ecommerce.integrations.triggerManualSync')
    async triggerManualSync(payload: {
        userId: string;
        projectId: string;
        integrationId: string;
    }) {
        return this.syncSchedulerService.triggerManualSync(
            payload.userId,
            payload.projectId,
            payload.integrationId
        );
    }

    @MessagePattern('ecommerce.integrations.pauseSync')
    async pauseSync(payload: { integrationId: string }) {
        this.syncSchedulerService.stopSyncForIntegration(payload.integrationId);
        return { success: true, message: 'Sync paused' };
    }

    @MessagePattern('ecommerce.integrations.resumeSync')
    async resumeSync(payload: { integrationId: string }) {
        await this.syncSchedulerService.restartSyncForIntegration(
            payload.integrationId
        );
        return { success: true, message: 'Sync resumed' };
    }
}
