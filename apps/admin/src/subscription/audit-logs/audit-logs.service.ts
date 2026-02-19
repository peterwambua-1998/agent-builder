import { Injectable } from '@nestjs/common';
import { SubscriberAuditLog } from './models/subscriber-audit-log.model';
import { Subscriber } from '../subscribers/models/subscriber.model';
import { SubscriberTeamMember } from '../team-members/models/subscriber-team-member.model';
import type { CreateAuditLogDto } from './dto/create-audit-log.dto';
import { Op } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class AuditLogsService {
    constructor(
        @InjectModel(SubscriberAuditLog)
        private auditLogModel: typeof SubscriberAuditLog
    ) {}

    async create(
        createAuditLogDto: CreateAuditLogDto,
        userId: string
    ): Promise<SubscriberAuditLog> {
        return this.auditLogModel.create({
            ...createAuditLogDto,
            performed_by_user_id: userId
        } as any);
    }

    async findBySubscriber(
        subscriberId: number,
        page = 1,
        limit = 20,
        userId: string | undefined
    ): Promise<{ data: SubscriberAuditLog[]; total: number }> {
        const offset = (page - 1) * limit;
        const whereClause: any = { subscriber_id: subscriberId };
        // Optionally add userId to the where clause if audit logs are user-specific
        // if (userId) {
        //   whereClause.performed_by_user_id = userId;
        // }
        const { count, rows } = await this.auditLogModel.findAndCountAll({
            where: whereClause,
            offset,
            limit,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: SubscriberTeamMember, as: 'team_member' }
            ],
            order: [['performed_at', 'DESC']]
        });
        return { data: rows, total: count };
    }

    async findByResource(
        resourceType: string,
        resourceId: number,
        page = 1,
        limit = 20,
        userId: string | undefined
    ): Promise<{ data: SubscriberAuditLog[]; total: number }> {
        const offset = (page - 1) * limit;
        const whereClause: any = {
            resource_type: resourceType,
            resource_id: resourceId
        };
        // Optionally add userId to the where clause if audit logs are user-specific
        // if (userId) {
        //   whereClause.performed_by_user_id = userId;
        // }
        const { count, rows } = await this.auditLogModel.findAndCountAll({
            where: whereClause,
            offset,
            limit,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: SubscriberTeamMember, as: 'team_member' }
            ],
            order: [['performed_at', 'DESC']]
        });
        return { data: rows, total: count };
    }

    async findByActionType(
        actionType: string,
        userId: string | undefined
    ): Promise<SubscriberAuditLog[]> {
        const whereClause: any = { action_type: actionType };
        // Optionally add userId to the where clause if audit logs are user-specific
        // if (userId) {
        //   whereClause.performed_by_user_id = userId;
        // }
        return this.auditLogModel.findAll({
            where: whereClause,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: SubscriberTeamMember, as: 'team_member' }
            ],
            order: [['performed_at', 'DESC']],
            limit: 100
        });
    }

    async findByDateRange(
        startDate: Date,
        endDate: Date,
        userId: string | undefined
    ): Promise<SubscriberAuditLog[]> {
        const whereClause: any = {
            performed_at: {
                [Op.between]: [startDate, endDate]
            }
        };
        // Optionally add userId to the where clause if audit logs are user-specific
        // if (userId) {
        //   whereClause.performed_by_user_id = userId;
        // }
        return this.auditLogModel.findAll({
            where: whereClause,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: SubscriberTeamMember, as: 'team_member' }
            ],
            order: [['performed_at', 'DESC']]
        });
    }

    async findOne(
        id: number,
        userId: string | undefined
    ): Promise<SubscriberAuditLog | null> {
        const whereClause: any = { id };
        // Optionally add userId to the where clause if audit logs are user-specific
        // if (userId) {
        //   whereClause.performed_by_user_id = userId;
        // }
        return this.auditLogModel.findByPk(id, {
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: SubscriberTeamMember, as: 'team_member' }
            ]
        });
    }

    // Helper method to log actions automatically
    async logAction(
        subscriberId: number,
        actionType: string,
        resourceType: string,
        resourceId: number,
        previousState?: object | null,
        newState?: object | null,
        ipAddress?: string,
        teamMemberId?: number,
        userId?: string // Added userId here
    ): Promise<SubscriberAuditLog> {
        return this.create(
            {
                subscriber_id: subscriberId,
                team_member_id: teamMemberId,
                action_type: actionType,
                resource_type: resourceType,
                resource_id: resourceId,
                previous_state: previousState ?? undefined,
                new_state: newState ?? undefined,
                ip_address: ipAddress
            },
            userId || 'system'
        ); // Pass userId to the create method
    }
}
