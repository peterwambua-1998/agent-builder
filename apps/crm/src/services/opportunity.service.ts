import {
    Injectable,
    NotFoundException,
    Inject,
    forwardRef
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Op } from 'sequelize';
import { Opportunity } from '../models/opportunity.model';
import { Lead } from '../models/lead.model';
import { LeadService } from './lead.service';

@Injectable()
export class OpportunityService {
    constructor(
        @InjectModel(Opportunity)
        private readonly opportunityModel: typeof Opportunity,
        @InjectModel(Lead)
        private readonly leadModel: typeof Lead,
        @Inject('ORDERS_SERVICE')
        private readonly ordersClient: ClientProxy,
        @Inject(forwardRef(() => LeadService))
        private readonly leadService: LeadService
    ) {}

    async findAll(filters: {
        page: number;
        limit: number;
        sortBy?: string;
        sortOrder?: string;
        projectId: string;
        assignedTo?: string;
        search?: string;
    }): Promise<{
        data: any[];
        total: number;
        page: number;
        pages: number;
    }> {
        const {
            page,
            limit,
            sortBy,
            sortOrder,
            projectId,
            assignedTo,
            search
        } = filters;

        const offset = (page - 1) * limit;
        const where: any = { projectId };

        if (assignedTo) {
            where.assignedTo = assignedTo;
        }

        if (search) {
            where[Op.or] = [
                { orderNumber: { [Op.iLike]: `%${search}%` } },
                { notes: { [Op.iLike]: `%${search}%` } }
            ];
        }

        const { count, rows } = await this.opportunityModel.findAndCountAll({
            where,
            limit,
            offset,
            order: [[sortBy || 'createdAt', sortOrder || 'DESC']]
        });

        // Fetch lead with client/contact details and order for each opportunity
        const opportunitiesWithDetails = await Promise.all(
            rows.map(async (opportunity) => {
                const oppData = opportunity.toJSON();

                try {
                    let lead: any = null;
                    let order: any = null;

                    // Fetch full lead data with client/contact using leadService
                    if (opportunity.leadId) {
                        try {
                            lead = await this.leadService.findOne(
                                opportunity.leadId
                            );
                        } catch (error) {
                            console.error(
                                `Failed to fetch lead ${opportunity.leadId}:`,
                                error
                            );
                        }
                    }

                    // Fetch Order details from Orders service (for WON opportunities)
                    if (opportunity.orderId) {
                        try {
                            const orderResponse = await firstValueFrom(
                                this.ordersClient.send('crm.orders.findOne', {
                                    id: opportunity.orderId
                                })
                            );
                            order = orderResponse?.data?.order || null;
                        } catch (error) {
                            console.error(
                                `Failed to fetch order ${opportunity.orderId}:`,
                                error
                            );
                        }
                    }

                    return { ...oppData, lead, order };
                } catch (error) {
                    console.error(
                        `Error fetching opportunity details for ${opportunity.id}:`,
                        error
                    );
                    return { ...oppData, lead: null, order: null };
                }
            })
        );

        return {
            data: opportunitiesWithDetails,
            total: count,
            page,
            pages: Math.ceil(count / limit)
        };
    }

    async findOne(id: string): Promise<any> {
        const opportunity = await this.opportunityModel.findByPk(id);

        if (!opportunity) {
            throw new NotFoundException(`Opportunity with ID ${id} not found`);
        }

        const oppData = opportunity.toJSON();

        try {
            let lead: any = null;
            let order: any = null;

            // Fetch full lead data with client/contact using leadService
            if (opportunity.leadId) {
                try {
                    lead = await this.leadService.findOne(opportunity.leadId);
                } catch (error) {
                    console.error(
                        `Failed to fetch lead ${opportunity.leadId}:`,
                        error
                    );
                }
            }

            // Fetch Order details from Orders service (for WON opportunities)
            if (opportunity.orderId) {
                try {
                    const orderResponse = await firstValueFrom(
                        this.ordersClient.send('crm.orders.findOne', {
                            id: opportunity.orderId
                        })
                    );
                    order = orderResponse?.data?.order || null;
                } catch (error) {
                    console.error(
                        `Failed to fetch order ${opportunity.orderId}:`,
                        error
                    );
                }
            }

            return { ...oppData, lead, order };
        } catch (error) {
            console.error(`Error fetching opportunity details:`, error);
            return { ...oppData, lead: null, order: null };
        }
    }

    async getStats(projectId: string): Promise<any> {
        const opportunities = await this.opportunityModel.findAll({
            where: { projectId },
            attributes: ['conversionValue', 'leadSource', 'leadCategory']
        });

        const totalValue = opportunities.reduce(
            (sum, opp) => sum + (Number(opp.conversionValue) || 0),
            0
        );

        const avgDealSize =
            opportunities.length > 0 ? totalValue / opportunities.length : 0;

        // Group by source
        const bySource: { [key: string]: number } = {};
        opportunities.forEach((opp) => {
            const source = opp.leadSource || 'UNKNOWN';
            bySource[source] = (bySource[source] || 0) + 1;
        });

        // Group by category
        const byCategory: { [key: string]: number } = {};
        opportunities.forEach((opp) => {
            const category = opp.leadCategory || 'UNKNOWN';
            byCategory[category] = (byCategory[category] || 0) + 1;
        });

        return {
            totalOpportunities: opportunities.length,
            totalValue,
            avgDealSize,
            bySource,
            byCategory
        };
    }
}
