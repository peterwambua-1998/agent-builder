import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { AuditLogsService } from './audit-logs.service';
import type { CreateAuditLogDto } from './dto/create-audit-log.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class AuditLogsController {
    constructor(private readonly auditLogsService: AuditLogsService) {}

    @MessagePattern('subscription.audit-logs.create')
    async create(data: {
        createAuditLogDto: CreateAuditLogDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.auditLogsService.create(
                data.createAuditLogDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Audit log created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create audit log',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.audit-logs.findBySubscriber')
    async findBySubscriber(data: {
        subscriberId: number;
        page?: number;
        limit?: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const { subscriberId, page = 1, limit = 20, userId } = data;
            const result = await this.auditLogsService.findBySubscriber(
                subscriberId,
                page,
                limit,
                userId
            );
            return ResponseUtil.paginated(
                result.data,
                page,
                limit,
                result.total,
                'Audit logs retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve audit logs',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.audit-logs.findByResource')
    async findByResource(data: {
        resourceType: string;
        resourceId: number;
        page?: number;
        limit?: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const {
                resourceType,
                resourceId,
                page = 1,
                limit = 20,
                userId
            } = data;
            const result = await this.auditLogsService.findByResource(
                resourceType,
                resourceId,
                page,
                limit,
                userId
            );
            return ResponseUtil.paginated(
                result.data,
                page,
                limit,
                result.total,
                'Resource audit logs retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve resource audit logs',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.audit-logs.findByActionType')
    async findByActionType(data: {
        actionType: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.auditLogsService.findByActionType(
                data.actionType,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Audit logs by action type retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve audit logs by action type',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.audit-logs.findByDateRange')
    async findByDateRange(data: {
        startDate: string;
        endDate: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const startDate = new Date(data.startDate);
            const endDate = new Date(data.endDate);
            const result = await this.auditLogsService.findByDateRange(
                startDate,
                endDate,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Audit logs by date range retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve audit logs by date range',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.audit-logs.findOne')
    async findOne(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.auditLogsService.findOne(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Audit log not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Audit log retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve audit log',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.audit-logs.logAction')
    async logAction(data: {
        subscriberId: number;
        actionType: string;
        resourceType: string;
        resourceId: number;
        previousState?: object;
        newState?: object;
        ipAddress?: string;
        teamMemberId?: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.auditLogsService.logAction(
                data.subscriberId,
                data.actionType,
                data.resourceType,
                data.resourceId,
                data.previousState || null,
                data.newState || null,
                data.ipAddress,
                data.teamMemberId,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Action logged successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to log action',
                error.message,
                400
            );
        }
    }
}
