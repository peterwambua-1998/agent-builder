import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { ApiTags } from '@nestjs/swagger';
import { LeadService } from '../services/lead.service';
import { LeadActivityService } from '../services/lead-activity.service';
import { LeadScoringService } from '../services/lead-scoring.service';
import { LeadAssignmentService } from '../services/lead-assignment.service';
import { CreateLeadDto } from '../dto/create-lead.dto';
import { UpdateLeadDto } from '../dto/update-lead.dto';
import { LeadFiltersDto } from '../dto/lead-filters.dto';
import { CreateActivityDto } from '../dto/create-activity.dto';
import {
    SendMessageDto,
    SendEmailTemplateDto,
    SendCustomEmailDto
} from '../dto/send-message.dto';
import { QualifyLeadDto } from '../dto/qualify-lead.dto';
import { ConvertLeadDto } from '../dto/convert-lead.dto';
// import { AiService } from '../shared/ai/ai.service';
import { EmailService } from '../services/email.service';
import { Potential } from '../services/potential.service';

@ApiTags('leads')
@Controller()
export class LeadController {
    constructor(
        private readonly leadService: LeadService,
        private readonly activityService: LeadActivityService,
        private readonly scoringService: LeadScoringService,
        private readonly assignmentService: LeadAssignmentService,
        // private readonly aiService: AiService,
        private readonly emailService: EmailService,
        private readonly potentialService: Potential
    ) {}

    @MessagePattern('leads.create')
async create(@Payload() data: { dto: CreateLeadDto; userId: string }) {
    try {
        console.log('Received leads.create request');
        console.log(' [CRM Controller] DTO:', JSON.stringify(data.dto, null, 2));
        console.log(' [CRM Controller] UserId:', data.userId);
        
        const result = await this.leadService.create(data.dto, data.userId);
        
        console.log('✅ [CRM Controller] Lead created successfully:', result?.id);
        return { success: true, data: result };
    } catch (error) {
        console.log('❌ [CRM Controller] Error:', error.message);
        console.log('🔴 [CRM Controller] Stack:', error.stack);
        console.log('🔴 [CRM Controller] Full error:', error);
        
        return { 
            success: false, 
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
            details: error.response?.message || error.toString()
        };
    }
}


    @MessagePattern('assign.agent')
    async assignLead(@Payload() data: { body: any; userId: string }) {
        console.log(data);

        try {
            const result = await this.leadService.assignLead(data);
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.findAll')
    async findAll(@Payload() filters: LeadFiltersDto) {
        try {
            const result = await this.leadService.findAll(filters);
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.findOne')
    async findOne(@Payload() identifier: string) {
        try {
            const isEmail =
                typeof identifier === 'string' && identifier.includes('@');
            const result = isEmail
                ? await this.leadService.findByEmail(identifier)
                : await this.leadService.findOne(identifier);

            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.findByCartId')
async findByCartIdHandler(data: { projectId: string; cartId: string }) {
    try {
        const lead = await this.leadService.findByCartId(data.projectId, data.cartId);
        return { success: true, data: lead };
    } catch (error) {
        return { success: false, error: error.message, data: null };
    }
}

    @MessagePattern('leads.update')
    async update(
        @Payload() data: { id: string; dto: UpdateLeadDto; userId: string }
    ) {
        try {
            const result = await this.leadService.update(
                data.id,
                data.dto,
                data.userId
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.remove')
    async remove(@Payload() data: { id: string; userId: string }) {
        try {
            return this.leadService.remove(data.id);
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.addActivity')
    async addActivity(
        @Payload()
        data: {
            leadId: string;
            dto: CreateActivityDto;
            userId: string;
        }
    ) {
        try {
            const result = await this.activityService.createActivity({
                ...data.dto,
                leadId: data.leadId,
                performedBy: data.userId
            });
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.getActivities')
    async getActivities(
        @Payload() data: { leadId: string; limit?: number; offset?: number }
    ) {
        try {
            const result = await this.activityService.getLeadActivities(
                data.leadId,
                data.limit || 20,
                data.offset || 0
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.recalculateScore')
    async recalculateScore(@Payload() id: string) {
        try {
            const lead = await this.leadService.findOne(id);
            const result =
                await this.scoringService.calculateAndUpdateScore(lead);
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // @MessagePattern('leads.getAiInsights')
    // async getAiInsights(@Payload() id: string) {
    //   try {
    //     const lead = await this.leadService.findOne(id);
    //     const [quality, qualification, activities] = await Promise.all([
    //       this.aiService.analyzeLeadQuality(lead),
    //       this.aiService.suggestLeadQualification(lead),
    //       this.activityService.getLeadActivities(id, 10, 0),
    //     ]);

    //     const followUpStrategy = await this.aiService.generateFollowUpStrategy(lead, activities);

    //     return {
    //       success: true,
    //       data: {
    //         quality,
    //         qualification,
    //         followUpStrategy,
    //       },
    //     };
    //   } catch (error) {
    //     return { success: false, error: error.message };
    //   }
    // }

    @MessagePattern('leads.bulkAssign')
    async bulkAssign(
        @Payload()
        data: {
            leadIds: string[];
            assignToId: string;
            userId: string;
        }
    ) {
        try {
            await this.leadService.bulkAssign(
                data.leadIds,
                data.assignToId,
                data.userId
            );
            return { success: true, message: 'Leads assigned successfully' };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.import')
    async importLeads(
        @Payload() data: { leads: CreateLeadDto[]; userId: string }
    ) {
        try {
            const results = await Promise.allSettled(
                data.leads.map((leadDto) =>
                    this.leadService.create(leadDto, data.userId)
                )
            );

            const successful = results.filter(
                (r) => r.status === 'fulfilled'
            ).length;
            const failed = results.filter(
                (r) => r.status === 'rejected'
            ).length;

            return {
                success: true,
                data: {
                    message: `Import completed. ${successful} succeeded, ${failed} failed.`,
                    successful,
                    failed
                }
            };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.getStats')
    async getStats(@Payload() payload: { userId: string; projectId: string }) {
        if (!payload.projectId) {
            throw new RpcException('project id not found');
        }
        try {
            const result = await this.leadService.getLeadStats(
                payload.projectId
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.logEmail')
    async logEmailActivity(
        @Payload()
        data: {
            leadId: string;
            emailData: {
                subject: string;
                body?: string;
                threadId?: string;
                direction: 'inbound' | 'outbound';
                performedBy?: string;
            };
        }
    ) {
        try {
            const result = await this.activityService.logEmailActivity(
                data.leadId,
                data.emailData
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.logCall')
    async logCallActivity(
        @Payload()
        data: {
            leadId: string;
            callData: {
                duration: number;
                outcome?: string;
                notes?: string;
                phoneNumber?: string;
                performedBy: string;
            };
        }
    ) {
        try {
            const result = await this.activityService.logCallActivity(
                data.leadId,
                data.callData
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.getActivityTimeline')
    async getActivityTimeline(
        @Payload() data: { leadId: string; days?: number }
    ) {
        try {
            const result = await this.activityService.getActivityTimeline(
                data.leadId,
                data.days || 30
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.sendEmail')
    async sendEmail(
        @Payload()
        data: {
            leadId: string;
            emailData: SendCustomEmailDto;
            userId: string;
        }
    ) {
        try {
            const lead = await this.leadService.findOne(data.leadId);

            const result = await this.emailService.sendLeadEmail(
                lead,
                {
                    subject: data.emailData.subject,
                    body: data.emailData.body,
                    isHtml: data.emailData.isHtml || false
                },
                data.userId
            );

            return {
                success: result.success,
                data: result,
                error: result.error
            };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.sendEmailTemplate')
    async sendEmailTemplate(
        @Payload()
        data: {
            leadId: string;
            templateData: SendEmailTemplateDto;
            userId: string;
        }
    ) {
        try {
            const lead = await this.leadService.findOne(data.leadId);

            const result = await this.emailService.sendTemplateEmail(
                lead,
                data.templateData,
                data.userId
            );

            return {
                success: result.success,
                data: result,
                error: result.error
            };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.verifyEmailConnection')
    async verifyEmailConnection() {
        try {
            const isConnected = await this.emailService.verifyConnection();
            return { success: true, data: { connected: isConnected } };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.qualify')
    async qualifyLead(
        @Payload()
        data: {
            leadId: string;
            qualificationData: QualifyLeadDto;
            userId: string;
        }
    ) {
        console.log('qualify');

        try {
            const result = await this.leadService.qualifyLead(
                data.leadId,
                data.qualificationData,
                data.userId
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.getPotentialClients')
    async getPotentialClients(@Payload() data: { projectId: string }) {
        try {
            const result = await this.potentialService.getClientAndContacts(
                data.projectId
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('leads.convert')
    async convertLead(
        @Payload() data: { leadId: string; conversionData: any; userId: string }
    ) {
        try {
            const result = await this.leadService.convertLead(
                data.leadId,
                data.conversionData,
                data.userId
            );
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('crm.leads.handle_agent_input')
    async handleAgentInput(
        @Payload()
        data: {
            sessionId: string;
            projectId: string;
            variableName: string;
            value: any;
            userId: string;
            agentId: string;
        }
    ) {
        try {
            const result = await this.leadService.handleAgentLeadUpdate(data);
            return { success: true, data: result };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    @MessagePattern('crm.leads.create_or_update')
    async createOrUpdateFromAgent(@Payload() data: any) {
        try {
            const result = await this.leadService.createOrUpdateFromAgent(data, data.userId || 'SYSTEM');
            return { success: true, data: result };
        } catch (error) {
            console.error('Error in crm.leads.create_or_update:', error);
            return { success: false, error: error.message };
        }
    }
}
