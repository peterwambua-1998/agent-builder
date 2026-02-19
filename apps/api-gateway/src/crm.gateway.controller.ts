import {
    Controller,
    Get,
    Post,
    Delete,
    Body,
    Param,
    UseGuards,
    Inject,
    Patch
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';

@Controller('crm')
@UseGuards(JwtAuthGuard)
export class CrmGatewayController {
    constructor(@Inject('CRM_SERVICE') private crmClient: ClientProxy) {}

    // Lead endpoints
    @Post('leads')
    async createLead(@Body() createLeadDto: any, @UserId() userId: string) {
        return this.crmClient.send('crm.lead.create', {
            dto: createLeadDto,
            userId
        });
    }

    @Get('leads')
    async findAllLeads(@UserId() userId: string) {
        return this.crmClient.send('crm.lead.findAll', { userId });
    }

    @Get('leads/:id')
    async findOneLead(@Param('id') id: string, @UserId() userId: string) {
        return this.crmClient.send('crm.lead.findOne', { id, userId });
    }

    @Patch('leads/:id')
    async updateLead(
        @Param('id') id: string,
        @Body() updateLeadDto: any,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.lead.update', {
            id,
            updateLeadDto,
            userId
        });
    }

    @Delete('leads/:id')
    async removeLead(@Param('id') id: string, @UserId() userId: string) {
        return this.crmClient.send('crm.lead.remove', { id, userId });
    }

    // Lead Activities endpoints
    @Post('lead-activities')
    async createLeadActivity(
        @Body() createLeadActivityDto: any,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.leadActivity.create', {
            dto: createLeadActivityDto,
            userId
        });
    }

    @Get('lead-activities')
    async findAllLeadActivities(@UserId() userId: string) {
        return this.crmClient.send('crm.leadActivity.findAll', { userId });
    }

    @Get('lead-activities/:id')
    async findOneLeadActivity(
        @Param('id') id: string,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.leadActivity.findOne', { id, userId });
    }

    @Patch('lead-activities/:id')
    async updateLeadActivity(
        @Param('id') id: string,
        @Body() updateLeadActivityDto: any,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.leadActivity.update', {
            id,
            updateLeadActivityDto,
            userId
        });
    }

    @Delete('lead-activities/:id')
    async removeLeadActivity(
        @Param('id') id: string,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.leadActivity.remove', { id, userId });
    }

    // Lead Profiles endpoints
    @Post('lead-profiles')
    async createLeadProfile(
        @Body() createLeadProfileDto: any,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.leadProfile.create', {
            dto: createLeadProfileDto,
            userId
        });
    }

    @Get('lead-profiles')
    async findAllLeadProfiles(@UserId() userId: string) {
        return this.crmClient.send('crm.leadProfile.findAll', { userId });
    }

    @Get('lead-profiles/:id')
    async findOneLeadProfile(
        @Param('id') id: string,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.leadProfile.findOne', { id, userId });
    }

    @Patch('lead-profiles/:id')
    async updateLeadProfile(
        @Param('id') id: string,
        @Body() updateLeadProfileDto: any,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.leadProfile.update', {
            id,
            updateLeadProfileDto,
            userId
        });
    }

    @Delete('lead-profiles/:id')
    async removeLeadProfile(@Param('id') id: string, @UserId() userId: string) {
        return this.crmClient.send('crm.leadProfile.remove', { id, userId });
    }

    // Lead Scores endpoints
    @Post('lead-scores')
    async createLeadScore(
        @Body() createLeadScoreDto: any,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.leadScore.create', {
            dto: createLeadScoreDto,
            userId
        });
    }

    @Get('lead-scores')
    async findAllLeadScores(@UserId() userId: string) {
        return this.crmClient.send('crm.leadScore.findAll', { userId });
    }

    @Get('lead-scores/:id')
    async findOneLeadScore(@Param('id') id: string, @UserId() userId: string) {
        return this.crmClient.send('crm.leadScore.findOne', { id, userId });
    }

    @Patch('lead-scores/:id')
    async updateLeadScore(
        @Param('id') id: string,
        @Body() updateLeadScoreDto: any,
        @UserId() userId: string
    ) {
        return this.crmClient.send('crm.leadScore.update', {
            id,
            updateLeadScoreDto,
            userId
        });
    }

    @Delete('lead-scores/:id')
    async removeLeadScore(@Param('id') id: string, @UserId() userId: string) {
        return this.crmClient.send('crm.leadScore.remove', { id, userId });
    }

    // Lang Chain endpoints (if applicable)
    @Post('lang-chain/detect-leads')
    async detectLeads(@Body() data: any, @UserId() userId: string) {
        return this.crmClient.send('crm.langChain.detectLeads', {
            data,
            userId
        });
    }
}
