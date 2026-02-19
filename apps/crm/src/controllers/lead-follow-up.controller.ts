import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    HttpCode,
    HttpStatus
} from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { LeadFollowUpService } from '../services/lead-follow-up.service';
import { CreateFollowUpDto } from '../dto/create-follow-up.dto';
import { UpdateFollowUpDto } from '../dto/update-follow-up.dto';
import { FollowUpFiltersDto } from '../dto/follow-up-filters.dto';

@Controller('follow-ups')
export class LeadFollowUpController {
    constructor(private readonly followUpService: LeadFollowUpService) {}

    // TCP Message Handlers for API Gateway communication
    @MessagePattern('followup.create')
    async createFollowUpTcp(@Payload() data: any) {
        try {
            const followUp = await this.followUpService.create(
                data,
                data.createdBy
            );
            return {
                success: true,
                data: followUp,
                message: 'Follow-up created successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create follow-up',
                error: error.message
            };
        }
    }

    @MessagePattern('followup.findAll')
    async findAllFollowUpsTcp(@Payload() filters: any) {
        console.log(filters);

        try {
            const result = await this.followUpService.findAll(filters);
            return {
                success: true,
                data: result.data,
                meta: {
                    total: result.total,
                    page: result.page,
                    pages: result.pages,
                    limit: filters.limit || 10
                }
            };
        } catch (error) {
            console.log('error ===', error);

            return {
                success: false,
                message: error.message || 'Failed to fetch follow-ups',
                error: error.message
            };
        }
    }

    @MessagePattern('followup.getUpcoming')
    async getUpcomingFollowUpsTcp(
        @Payload() data: { assignedTo?: string; hours?: number }
    ) {
        try {
            const followUps = await this.followUpService.getUpcomingFollowUps(
                data.assignedTo,
                data.hours
            );
            return {
                success: true,
                data: followUps,
                message: `Found ${followUps.length} upcoming follow-ups`
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch upcoming follow-ups',
                error: error.message
            };
        }
    }

    @MessagePattern('followup.getOverdue')
    async getOverdueFollowUpsTcp(@Payload() data: { assignedTo?: string }) {
        try {
            const followUps = await this.followUpService.getOverdueFollowUps(
                data.assignedTo
            );
            return {
                success: true,
                data: followUps,
                message: `Found ${followUps.length} overdue follow-ups`
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch overdue follow-ups',
                error: error.message
            };
        }
    }

    @MessagePattern('followup.getStats')
    async getFollowUpStatsTcp(@Payload() data: { assignedTo?: string }) {
        try {
            const stats = await this.followUpService.getFollowUpStats(
                data.assignedTo
            );
            return {
                success: true,
                data: stats
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch follow-up stats',
                error: error.message
            };
        }
    }

    @MessagePattern('followup.findOne')
    async findOneFollowUpTcp(@Payload() id: string) {
        try {
            const followUp = await this.followUpService.findOne(id);
            return {
                success: true,
                data: followUp
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Follow-up not found',
                error: error.message
            };
        }
    }

    @MessagePattern('followup.update')
    async updateFollowUpTcp(
        @Payload() data: { id: string; dto: UpdateFollowUpDto; userId: string }
    ) {
        try {
            const followUp = await this.followUpService.update(
                data.id,
                data.dto,
                data.userId
            );
            return {
                success: true,
                data: followUp,
                message: 'Follow-up updated successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update follow-up',
                error: error.message
            };
        }
    }

    @MessagePattern('followup.complete')
    async markAsCompletedTcp(
        @Payload()
        data: {
            id: string;
            userId: string;
            completionNotes?: string;
            actualOutcome?: string;
        }
    ) {
        try {
            const followUp = await this.followUpService.markAsCompleted(
                data.id,
                data.userId,
                data.completionNotes,
                data.actualOutcome
            );
            return {
                success: true,
                data: followUp,
                message: 'Follow-up marked as completed'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to complete follow-up',
                error: error.message
            };
        }
    }

    @MessagePattern('followup.sendReminder')
    async sendReminderTcp(@Payload() id: string) {
        try {
            await this.followUpService.sendReminder(id);
            return {
                success: true,
                message: 'Reminder sent successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to send reminder',
                error: error.message
            };
        }
    }

    @MessagePattern('followup.remove')
    async removeFollowUpTcp(@Payload() data: { id: string; userId: string }) {
        try {
            await this.followUpService.remove(data.id, data.userId);
            return {
                success: true,
                message: 'Follow-up cancelled successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to cancel follow-up',
                error: error.message
            };
        }
    }
}
