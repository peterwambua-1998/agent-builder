import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    Query,
    HttpStatus,
    HttpCode,
    ParseUUIDPipe,
    UseGuards,
    UseInterceptors,
    ClassSerializerInterceptor,
    Inject
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBearerAuth
} from '@nestjs/swagger';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';

@ApiTags('leads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
@Controller('leads')
export class LeadsGatewayController {
    constructor(@Inject('CRM_SERVICE') private client: ClientProxy) { }

    // ============ AUTOMATION WORKFLOW ENDPOINTS ============
    @Post('automation/activate-workflow')
    activateWorkflow(
        @Body()
        payload: {
            adminWorkflowId: string;
            projectId: string;
            knowledgebases: Array<{
                adminKnowledgebaseId: string;
                name: string;
            }>;
            configuration?: any;
        }
    ) {
        return this.client.send(
            'lead.activate.workflow',
            payload
        );
    }

    @Get('automation/activated-workflows')
    getActivatedWorkflows(
        @Query('projectId') projectId: string,
        @Query('active') active?: string
    ) {
        return this.client.send(
            'lead.automation.getActivatedWorkflows',
            { projectId, active }
        );
    }

    @Post()
    @ApiOperation({ summary: 'Create a new lead' })
    @ApiResponse({
        status: HttpStatus.CREATED,
        description: 'Lead created successfully'
    })
    async create(
        @Body() createLeadDto: any,
        @UserId() userId: string
    ): Promise<Observable<any>> {
        let res = this.client.send('leads.create', {
            dto: createLeadDto,
            userId
        });

        console.log(res);

        return res;
    }

    @Get()
    @ApiOperation({ summary: 'Get all leads with filters' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Leads retrieved successfully'
    })
    async findAll(@Query() filters: any): Promise<Observable<any>> {
        return this.client.send('leads.findAll', filters);
    }

    @Get('stats')
    @ApiOperation({ summary: 'Get lead statistics' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Statistics retrieved successfully'
    })
    async getStats(
        @UserId() userId: string,
        @Query('projectId') projectId?: string
    ): Promise<Observable<any>> {
        if (!projectId) {
        }
        return this.client.send('leads.getStats', {
            userId,
            projectId
        });
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get a lead by ID' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Lead retrieved successfully'
    })
    async findOne(
        @Param('id', ParseUUIDPipe) id: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.findOne', id);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update a lead' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Lead updated successfully'
    })
    async update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateLeadDto: any,
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.update', {
            id,
            dto: updateLeadDto,
            userId
        });
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete a lead' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Lead deleted successfully'
    })
    async remove(
        @Param('id', ParseUUIDPipe) id: string,
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.remove', {
            id,
            userId
        });
    }

    @Post(':id/activities')
    @ApiOperation({ summary: 'Add activity to a lead' })
    @ApiResponse({
        status: HttpStatus.CREATED,
        description: 'Activity created successfully'
    })
    async addActivity(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() createActivityDto: any,
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.addActivity', {
            leadId: id,
            dto: createActivityDto,
            userId
        });
    }

    @Get(':id/activities')
    @ApiOperation({ summary: 'Get lead activities' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Activities retrieved successfully'
    })
    async getActivities(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('limit') limit: number = 20,
        @Query('offset') offset: number = 0
    ): Promise<Observable<any>> {
        return this.client.send('leads.getActivities', {
            leadId: id,
            limit,
            offset
        });
    }

    @Post(':id/score/recalculate')
    @ApiOperation({ summary: 'Recalculate lead score' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Score recalculated successfully'
    })
    async recalculateScore(
        @Param('id', ParseUUIDPipe) id: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.recalculateScore', id);
    }

    @Get(':id/ai-insights')
    @ApiOperation({ summary: 'Get AI insights for a lead' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'AI insights retrieved successfully'
    })
    async getAiInsights(
        @Param('id', ParseUUIDPipe) id: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.getAiInsights', id);
    }

    @Post('/assign')
    @ApiOperation({ summary: 'Assign lead to agent/member' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Lead assigned successfully'
    })
    async assignLead(@Body() body: any, @UserId() userId: string) {
        return this.client.send('assign.agent', { body, userId });
    }

    @Post('bulk/assign')
    @ApiOperation({ summary: 'Bulk assign leads' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Leads assigned successfully'
    })
    async bulkAssign(
        @Body() body: { leadIds: string[]; assignToId: string },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.bulkAssign', {
            leadIds: body.leadIds,
            assignToId: body.assignToId,
            userId
        });
    }

    @Post('import')
    @ApiOperation({ summary: 'Import leads from CSV' })
    @ApiResponse({
        status: HttpStatus.CREATED,
        description: 'Leads imported successfully'
    })
    async importLeads(
        @Body() body: { leads: any[] },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.import', {
            leads: body.leads,
            userId
        });
    }

    @Post(':id/activities/email')
    @ApiOperation({ summary: 'Log email activity' })
    @ApiResponse({
        status: HttpStatus.CREATED,
        description: 'Email activity logged successfully'
    })
    async logEmailActivity(
        @Param('id', ParseUUIDPipe) id: string,
        @Body()
        emailData: {
            subject: string;
            body?: string;
            threadId?: string;
            direction: 'inbound' | 'outbound';
        },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.logEmail', {
            leadId: id,
            emailData: {
                ...emailData,
                performedBy: userId
            }
        });
    }

    @Post(':id/activities/call')
    @ApiOperation({ summary: 'Log call activity' })
    @ApiResponse({
        status: HttpStatus.CREATED,
        description: 'Call activity logged successfully'
    })
    async logCallActivity(
        @Param('id', ParseUUIDPipe) id: string,
        @Body()
        callData: {
            duration: number;
            outcome?: string;
            notes?: string;
            phoneNumber?: string;
        },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.logCall', {
            leadId: id,
            callData: {
                ...callData,
                performedBy: userId
            }
        });
    }

    @Get(':id/activities/timeline')
    @ApiOperation({ summary: 'Get activity timeline for lead' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Timeline retrieved successfully'
    })
    async getActivityTimeline(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('days') days: number = 30
    ): Promise<Observable<any>> {
        return this.client.send('leads.getActivityTimeline', {
            leadId: id,
            days
        });
    }

    @Post(':id/follow-up')
    @ApiOperation({ summary: 'Schedule follow-up for lead' })
    @ApiResponse({
        status: HttpStatus.CREATED,
        description: 'Follow-up scheduled successfully'
    })
    async scheduleFollowUp(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { followUpDate: Date; assignedTo?: string },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.scheduleFollowUp', {
            leadId: id,
            followUpDate: body.followUpDate,
            assignedTo: body.assignedTo || userId
        });
    }

    @Post(':id/send-email')
    @ApiOperation({ summary: 'Send email to lead' })
    @ApiResponse({
        status: HttpStatus.CREATED,
        description: 'Email sent successfully'
    })
    async sendEmail(
        @Param('id', ParseUUIDPipe) id: string,
        @Body()
        emailData: {
            subject: string;
            body: string;
            isHtml?: boolean;
        },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.sendEmail', {
            leadId: id,
            emailData,
            userId
        });
    }

    @Post(':id/send-email-template')
    @ApiOperation({ summary: 'Send template email to lead' })
    @ApiResponse({
        status: HttpStatus.CREATED,
        description: 'Template email sent successfully'
    })
    async sendEmailTemplate(
        @Param('id', ParseUUIDPipe) id: string,
        @Body()
        templateData: {
            templateType: 'welcome' | 'follow_up' | 'qualification' | 'custom';
            customSubject?: string;
            customBody?: string;
            variables?: Record<string, any>;
        },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.sendEmailTemplate', {
            leadId: id,
            templateData,
            userId
        });
    }

    @Get('email/verify-connection')
    @ApiOperation({ summary: 'Verify email service connection' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Email connection status retrieved'
    })
    async verifyEmailConnection(): Promise<Observable<any>> {
        return this.client.send('leads.verifyEmailConnection', {});
    }

    @Get(':id/email-history')
    @ApiOperation({ summary: 'Get email history for lead' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Email history retrieved successfully'
    })
    async getEmailHistory(
        @Param('id', ParseUUIDPipe) id: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.getEmailHistory', {
            leadId: id
        });
    }

    @Post(':id/classify')
    @ApiOperation({ summary: 'Classify lead during creation process' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Lead classified successfully'
    })
    async classifyLead(
        @Param('id', ParseUUIDPipe) id: string,
        @Body()
        classificationData: {
            targetAudience?: string;
            productFit?: string;
            urgencyLevel?: string;
            decisionMakingLevel?: string;
            notes?: string;
        },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.classify', {
            leadId: id,
            classificationData,
            userId
        });
    }

    @Post(':id/qualify')
    @ApiOperation({
        summary: 'Qualify lead with BANT assessment (done by assigned member)'
    })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Lead qualified successfully'
    })
    async qualifyLead(
        @Param('id', ParseUUIDPipe) id: string,
        @Body()
        qualificationData: {
            budget: number;
            authority: string;
            need: string;
            timeline: Date;
            budgetConfirmed?: boolean;
            authorityConfirmed?: boolean;
            needValidated?: boolean;
            timelineConfirmed?: boolean;
            qualificationNotes?: string;
            nextSteps?: string[];
            additionalData?: Record<string, any>;
        },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.qualify', {
            leadId: id,
            qualificationData,
            userId
        });
    }

    @Post(':id/convert')
    @ApiOperation({ summary: 'Convert lead to WON or LOST' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Lead converted successfully'
    })
    async convertLead(
        @Param('id', ParseUUIDPipe) id: string,
        @Body()
        conversionData: {
            outcome: 'WON' | 'LOST';
            notes?: string;
        },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.convert', {
            leadId: id,
            conversionData,
            userId
        });
    }

    // Opportunities endpoints (specific routes first, parameterized routes last)
    @Get('opportunities/stats')
    @ApiOperation({ summary: 'Get opportunity statistics' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Statistics retrieved successfully'
    })
    async getOpportunityStats(
        @Query('projectId') projectId: string
    ): Promise<Observable<any>> {
        return this.client.send('opportunities.getStats', { projectId });
    }

    @Get('opportunities/list')
    @ApiOperation({ summary: 'Get all opportunities with filters' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Opportunities retrieved successfully'
    })
    async findAllOpportunities(
        @Query() filters: any
    ): Promise<Observable<any>> {
        // Convert page and limit to numbers
        const processedFilters = {
            ...filters,
            page: filters.page ? parseInt(filters.page) : 1,
            limit: filters.limit ? parseInt(filters.limit) : 25
        };
        return this.client.send('opportunities.findAll', processedFilters);
    }

    @Get('opportunities/:id')
    @ApiOperation({ summary: 'Get an opportunity by ID' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Opportunity retrieved successfully'
    })
    async findOneOpportunity(
        @Param('id', ParseUUIDPipe) id: string
    ): Promise<Observable<any>> {
        return this.client.send('opportunities.findOne', id);
    }

    @Get('qualification-tasks')
    @ApiOperation({
        summary: 'Get leads pending qualification for assigned member'
    })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Qualification tasks retrieved successfully'
    })
    async getQualificationTasks(
        @Query('assignedTo') assignedTo?: string,
        @Query('status') status?: string
    ): Promise<Observable<any>> {
        return this.client.send('leads.getQualificationTasks', {
            assignedTo,
            status
        });
    }

    // Follow-up management endpoints
    @Post(':id/follow-ups')
    @ApiOperation({ summary: 'Create follow-up for lead' })
    @ApiResponse({
        status: HttpStatus.CREATED,
        description: 'Follow-up created successfully'
    })
    async createFollowUp(
        @Param('id', ParseUUIDPipe) leadId: string,
        @Body() createFollowUpDto: any,
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('followup.create', {
            ...createFollowUpDto,
            leadId,
            createdBy: userId
        });
    }

    @Get('follow-ups/get')
    @ApiOperation({ summary: 'Get all follow-ups with filters' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Follow-ups retrieved successfully'
    })
    async getAllFollowUps(
        @Query('leadId') leadId: string,
        @Query('sortBy') sortBy: string,
        @Query('sortOrder') sortOrder: string
    ): Promise<Observable<any>> {
        console.log('leadId', leadId);
        console.log('sortBy', sortBy);
        console.log('sortOrder', sortOrder);
        // Clean up empty string values that would fail UUID validation
        // const cleanFilters = Object.entries(filters).reduce((acc, [key, value]) => {
        //   if (value !== '' && value !== undefined && value !== null) {
        //     acc[key] = value;
        //   }
        //   return acc;
        // }, {} as any);

        return this.client.send('followup.findAll', {
            leadId,
            sortBy,
            sortOrder
        });
    }

    @Get('follow-ups/upcoming')
    @ApiOperation({ summary: 'Get upcoming follow-ups' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Upcoming follow-ups retrieved successfully'
    })
    async getUpcomingFollowUps(
        @Query('assignedTo') assignedTo?: string,
        @Query('hours') hours?: string
    ): Promise<Observable<any>> {
        const hoursNumber = hours ? parseInt(hours) : 24;
        return this.client.send('followup.getUpcoming', {
            assignedTo,
            hours: hoursNumber
        });
    }

    @Get('follow-ups/overdue')
    @ApiOperation({ summary: 'Get overdue follow-ups' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Overdue follow-ups retrieved successfully'
    })
    async getOverdueFollowUps(
        @Query('assignedTo') assignedTo?: string
    ): Promise<Observable<any>> {
        return this.client.send('followup.getOverdue', { assignedTo });
    }

    @Get('follow-ups/stats')
    @ApiOperation({ summary: 'Get follow-up statistics' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Follow-up stats retrieved successfully'
    })
    async getFollowUpStats(
        @Query('assignedTo') assignedTo?: string
    ): Promise<Observable<any>> {
        return this.client.send('followup.getStats', { assignedTo });
    }

    @Get('follow-ups/:followUpId')
    @ApiOperation({ summary: 'Get follow-up by ID' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Follow-up retrieved successfully'
    })
    async getFollowUpById(
        @Param('followUpId', ParseUUIDPipe) followUpId: string
    ): Promise<Observable<any>> {
        return this.client.send('followup.findOne', followUpId);
    }

    @Put('follow-ups/:followUpId')
    @ApiOperation({ summary: 'Update follow-up' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Follow-up updated successfully'
    })
    async updateFollowUp(
        @Param('followUpId', ParseUUIDPipe) followUpId: string,
        @Body() updateFollowUpDto: any,
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('followup.update', {
            id: followUpId,
            dto: updateFollowUpDto,
            userId
        });
    }

    @Post('follow-ups/:followUpId/complete')
    @ApiOperation({ summary: 'Mark follow-up as completed' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Follow-up marked as completed'
    })
    async completeFollowUp(
        @Param('followUpId', ParseUUIDPipe) followUpId: string,
        @Body() body: { completionNotes?: string; actualOutcome?: string },
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('followup.complete', {
            id: followUpId,
            completionNotes: body.completionNotes,
            actualOutcome: body.actualOutcome,
            userId
        });
    }

    @Post('follow-ups/:followUpId/reminder')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Send follow-up reminder' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Reminder sent successfully'
    })
    async sendFollowUpReminder(
        @Param('followUpId', ParseUUIDPipe) followUpId: string
    ): Promise<Observable<any>> {
        return this.client.send('followup.sendReminder', followUpId);
    }

    @Delete('follow-ups/:followUpId')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Cancel follow-up' })
    @ApiResponse({
        status: HttpStatus.NO_CONTENT,
        description: 'Follow-up cancelled successfully'
    })
    async cancelFollowUp(
        @Param('followUpId', ParseUUIDPipe) followUpId: string,
        @UserId() userId: string
    ): Promise<Observable<any>> {
        return this.client.send('followup.remove', {
            id: followUpId,
            userId
        });
    }
}
