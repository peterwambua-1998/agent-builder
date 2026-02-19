## src/modules/leads/services/lead-scoring.service.ts
```javascript
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Lead } from '../models/lead.model';
import { LeadScore } from '../models/lead-score.model';
import { AiService } from '../../shared/ai/ai.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface ScoringFactors {
  engagement: number;
  demographic: number;
  behavioral: number;
  bant: number;
}

@Injectable()
export class LeadScoringService {
  private readonly scoringWeights = {
    engagement: 0.25,
    demographic: 0.20,
    behavioral: 0.25,
    bant: 0.30,
  };

  constructor(
    @InjectModel(Lead)
    private readonly leadModel: typeof Lead,
    @InjectModel(LeadScore)
    private readonly leadScoreModel: typeof LeadScore,
    private readonly aiService: AiService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async calculateAndUpdateScore(lead: Lead): Promise<LeadScore> {
    const factors = await this.calculateScoringFactors(lead);
    const totalScore = this.calculateTotalScore(factors);
    
    // Get AI insights
    const aiInsights = await this.aiService.analyzeLeadQuality(lead);
    
    // Update lead score
    await lead.update({ 
      score: totalScore,
      bantScore: this.calculateBantScore(lead),
    });

    // Create score history record
    const scoreRecord = await this.leadScoreModel.create({
      leadId: lead.id,
      score: totalScore,
      reason: this.generateScoreReason(factors),
      factors,
      aiInsights,
    });

    // Emit score change event
    this.eventEmitter.emit('lead.score.updated', { 
      lead, 
      score: totalScore, 
      factors,
      aiInsights 
    });

    return scoreRecord;
  }

  private async calculateScoringFactors(lead: Lead): Promise<ScoringFactors> {
    const engagement = await this.calculateEngagementScore(lead);
    const demographic = this.calculateDemographicScore(lead);
    const behavioral = await this.calculateBehavioralScore(lead);
    const bant = this.calculateBantScoreValue(lead);

    return {
      engagement,
      demographic,
      behavioral,
      bant,
    };
  }

  private async calculateEngagementScore(lead: Lead): Promise<number> {
    let score = 0;
    
    // Email opens and clicks
    if (lead.sourceMetadata?.emailEngagement) {
      const { opens, clicks } = lead.sourceMetadata.emailEngagement;
      score += Math.min((opens || 0) * 5, 30);
      score += Math.min((clicks || 0) * 10, 40);
    }

    // Website visits
    if (lead.sourceMetadata?.websiteVisits) {
      score += Math.min(lead.sourceMetadata.websiteVisits * 3, 30);
    }

    // Recent activity
    const recentActivities = await lead.$count('activities', {
      where: {
        createdAt: {
          [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
        },
      },
    });
    score += Math.min(recentActivities * 10, 40);

    return Math.min(score, 100);
  }

  private calculateDemographicScore(lead: Lead): number {
    let score = 0;

    // Job title scoring
    const highValueTitles = ['CEO', 'CTO', 'Director', 'VP', 'Manager'];
    if (lead.jobTitle) {
      const titleMatch = highValueTitles.some(title => 
        lead.jobTitle.toLowerCase().includes(title.toLowerCase())
      );
      if (titleMatch) score += 40;
    }

    // Company size (if available in custom fields)
    if (lead.customFields?.companySize) {
      const size = lead.customFields.companySize;
      if (size > 1000) score += 30;
      else if (size > 100) score += 20;
      else if (size > 10) score += 10;
    }

    // Industry match (if configured)
    if (lead.customFields?.industry) {
      const targetIndustries = ['Technology', 'Finance', 'Healthcare'];
      if (targetIndustries.includes(lead.customFields.industry)) {
        score += 30;
      }
    }

    return Math.min(score, 100);
  }

  private async calculateBehavioralScore(lead: Lead): Promise<number> {
    let score = 0;

    // Response time
    const activities = await lead.$get('activities', {
      limit: 10,
      order: [['createdAt', 'DESC']],
    });

    if (activities.length > 0) {
      // Quick responses indicate interest
      const avgResponseTime = this.calculateAvgResponseTime(activities);
      if (avgResponseTime < 60) score += 40; // Less than 1 hour
      else if (avgResponseTime < 1440) score += 20; // Less than 1 day
    }

    // Content consumption
    if (lead.sourceMetadata?.contentDownloads) {
      score += Math.min(lead.sourceMetadata.contentDownloads * 10, 30);
    }

    // Product interest
    if (lead.products && lead.products.length > 0) {
      score += Math.min(lead.products.length * 10, 30);
    }

    return Math.min(score, 100);
  }

  private calculateBantScoreValue(lead: Lead): number {
    if (!lead.bantScore) return 0;
    return lead.bantScore.overall || 0;
  }

  private calculateBantScore(lead: Lead): any {
    const scores = {
      budget: 0,
      authority: 0,
      need: 0,
      timeline: 0,
      overall: 0,
    };

    // Budget scoring
    if (lead.budget) {
      if (lead.budget >= 100000) scores.budget = 100;
      else if (lead.budget >= 50000) scores.budget = 75;
      else if (lead.budget >= 10000) scores.budget = 50;
      else if (lead.budget >= 1000) scores.budget = 25;
    }

    // Authority scoring
    const authorityKeywords = ['decision', 'maker', 'approve', 'budget', 'authority'];
    if (lead.authority) {
      const matchCount = authorityKeywords.filter(keyword =>
        lead.authority.toLowerCase().includes(keyword)
      ).length;
      scores.authority = Math.min(matchCount * 20, 100);
    }

    // Need scoring
    if (lead.need) {
      const needLength = lead.need.split(' ').length;
      scores.need = Math.min(needLength * 5, 100);
    }

    // Timeline scoring
    if (lead.timeline) {
      const daysUntilTimeline = Math.floor(
        (new Date(lead.timeline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      if (daysUntilTimeline <= 30) scores.timeline = 100;
      else if (daysUntilTimeline <= 90) scores.timeline = 75;
      else if (daysUntilTimeline <= 180) scores.timeline = 50;
      else scores.timeline = 25;
    }

    // Calculate overall BANT score
    scores.overall = (
      scores.budget * 0.3 +
      scores.authority * 0.25 +
      scores.need * 0.25 +
      scores.timeline * 0.2
    );

    return scores;
  }

  private calculateTotalScore(factors: ScoringFactors): number {
    const weightedScore = 
      factors.engagement * this.scoringWeights.engagement +
      factors.demographic * this.scoringWeights.demographic +
      factors.behavioral * this.scoringWeights.behavioral +
      factors.bant * this.scoringWeights.bant;

    return Math.round(weightedScore);
  }

  private generateScoreReason(factors: ScoringFactors): string {
    const reasons = [];
    
    if (factors.engagement > 70) reasons.push('High engagement');
    if (factors.demographic > 70) reasons.push('Strong demographic fit');
    if (factors.behavioral > 70) reasons.push('Positive behavioral signals');
    if (factors.bant > 70) reasons.push('Strong BANT qualification');

    if (reasons.length === 0) {
      if (factors.engagement < 30) reasons.push('Low engagement');
      if (factors.demographic < 30) reasons.push('Poor demographic fit');
      if (factors.behavioral < 30) reasons.push('Weak behavioral signals');
      if (factors.bant < 30) reasons.push('Weak BANT qualification');
    }

    return reasons.join(', ') || 'Score calculated based on multiple factors';
  }

  private calculateAvgResponseTime(activities: any[]): number {
    // Implementation to calculate average response time in minutes
    return 120; // Placeholder
  }

  async bulkScoreLeads(leadIds: string[]): Promise<void> {
    const leads = await this.leadModel.findAll({
      where: { id: leadIds },
    });

    for (const lead of leads) {
      await this.calculateAndUpdateScore(lead);
    }
  }
}

```

## src/modules/leads/services/lead-assignment.service.ts
```javascript
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Lead } from '../models/lead.model';
import { User } from '../../users/models/user.model';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';

export enum AssignmentStrategy {
  ROUND_ROBIN = 'ROUND_ROBIN',
  LOAD_BALANCED = 'LOAD_BALANCED',
  EXPERTISE_BASED = 'EXPERTISE_BASED',
  TERRITORY_BASED = 'TERRITORY_BASED',
}

@Injectable()
export class LeadAssignmentService {
  private lastAssignedUserId: string | null = null;

  constructor(
    @InjectModel(Lead)
    private readonly leadModel: typeof Lead,
    @InjectModel(User)
    private readonly userModel: typeof User,
    private readonly configService: ConfigService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async autoAssignLead(
    lead: Lead,
    strategy: AssignmentStrategy = AssignmentStrategy.ROUND_ROBIN,
  ): Promise<string | null> {
    const availableAgents = await this.getAvailableAgents();
    
    if (availableAgents.length === 0) {
      return null;
    }

    let assignedUserId: string;

    switch (strategy) {
      case AssignmentStrategy.ROUND_ROBIN:
        assignedUserId = await this.roundRobinAssignment(availableAgents);
        break;
      case AssignmentStrategy.LOAD_BALANCED:
        assignedUserId = await this.loadBalancedAssignment(availableAgents);
        break;
      case AssignmentStrategy.EXPERTISE_BASED:
        assignedUserId = await this.expertiseBasedAssignment(lead, availableAgents);
        break;
      case AssignmentStrategy.TERRITORY_BASED:
        assignedUserId = await this.territoryBasedAssignment(lead, availableAgents);
        break;
      default:
        assignedUserId = await this.roundRobinAssignment(availableAgents);
    }

    if (assignedUserId) {
      await lead.update({ assignedTo: assignedUserId });
      
      this.eventEmitter.emit('lead.assigned', {
        lead,
        assignedTo: assignedUserId,
        strategy,
      });
    }

    return assignedUserId;
  }

  private async getAvailableAgents(): Promise<User[]> {
    return this.userModel.findAll({
      where: {
        role: 'SALES_AGENT',
        isActive: true,
        // Additional conditions like working hours, capacity, etc.
      },
    });
  }

  private async roundRobinAssignment(agents: User[]): Promise<string> {
    if (!this.lastAssignedUserId) {
      this.lastAssignedUserId = agents[0].id;
      return agents[0].id;
    }

    const lastIndex = agents.findIndex(agent => agent.id === this.lastAssignedUserId);
    const nextIndex = (lastIndex + 1) % agents.length;
    this.lastAssignedUserId = agents[nextIndex].id;
    
    return agents[nextIndex].id;
  }

  private async loadBalancedAssignment(agents: User[]): Promise<string> {
    const agentLoads = await Promise.all(
      agents.map(async (agent) => {
        const activeLeadCount = await this.leadModel.count({
          where: {
            assignedTo: agent.id,
            status: {
              [Op.notIn]: ['CONVERTED', 'LOST'],
            },
          },
        });
        return { agent, load: activeLeadCount };
      }),
    );

    // Sort by load and assign to agent with lowest load
    agentLoads.sort((a, b) => a.load - b.load);
    return agentLoads[0].agent.id;
  }

  private async expertiseBasedAssignment(
    lead: Lead,
    agents: User[],
  ): Promise<string> {
    // Match lead products with agent expertise
    if (lead.products && lead.products.length > 0) {
      for (const agent of agents) {
        const agentExpertise = agent.metadata?.expertise || [];
        const matchingProducts = lead.products.filter(product =>
          agentExpertise.includes(product),
        );
        
        if (matchingProducts.length > 0) {
          return agent.id;
        }
      }
    }

    // Fallback to round-robin if no expertise match
    return this.roundRobinAssignment(agents);
  }

  private async territoryBasedAssignment(
    lead: Lead,
    agents: User[],
  ): Promise<string> {
    // Match lead location with agent territory
    if (lead.customFields?.territory) {
      for (const agent of agents) {
        const agentTerritories = agent.metadata?.territories || [];
        if (agentTerritories.includes(lead.customFields.territory)) {
          return agent.id;
        }
      }
    }

    // Fallback to load-balanced if no territory match
    return this.loadBalancedAssignment(agents);
  }

  async reassignLeads(
    fromUserId: string,
    toUserId: string,
    leadIds?: string[],
  ): Promise<number> {
    const where: any = { assignedTo: fromUserId };
    if (leadIds) {
      where.id = leadIds;
    }

    const [affectedRows] = await this.leadModel.update(
      { assignedTo: toUserId },
      { where },
    );

    this.eventEmitter.emit('leads.reassigned', {
      from: fromUserId,
      to: toUserId,
      count: affectedRows,
      leadIds,
    });

    return affectedRows;
  }
}
```

## src/modules/leads/services/lead-activity.service.ts

```javascript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { LeadActivity, ActivityType } from '../models/lead-activity.model';
import { Lead } from '../models/lead.model';
import { User } from '../../users/models/user.model';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { CacheService } from '../../shared/services/cache.service';

export interface CreateActivityDto {
  leadId: string;
  type: ActivityType | string;
  title: string;
  description?: string;
  metadata?: Record<string, any>;
  performedBy?: string;
  activityDate?: Date;
  isAutomated?: boolean;
}

export interface ActivityFilters {
  leadId?: string;
  type?: ActivityType;
  performedBy?: string;
  isAutomated?: boolean;
  startDate?: Date;
  endDate?: Date;
}

@Injectable()
export class LeadActivityService {
  constructor(
    @InjectModel(LeadActivity)
    private readonly activityModel: typeof LeadActivity,
    @InjectModel(Lead)
    private readonly leadModel: typeof Lead,
    private readonly eventEmitter: EventEmitter2,
    @InjectQueue('leads')
    private readonly leadsQueue: Queue,
    private readonly cacheService: CacheService,
  ) {}

  async createActivity(data: CreateActivityDto): Promise<LeadActivity> {
    // Verify lead exists
    const lead = await this.leadModel.findByPk(data.leadId);
    if (!lead) {
      throw new NotFoundException(`Lead with ID ${data.leadId} not found`);
    }

    // Create the activity
    const activity = await this.activityModel.create({
      ...data,
      activityDate: data.activityDate || new Date(),
    });

    // Update lead's last contacted timestamp for certain activity types
    const contactActivityTypes = [
      ActivityType.EMAIL,
      ActivityType.CALL,
      ActivityType.MEETING,
    ];
    
    if (contactActivityTypes.includes(data.type as ActivityType)) {
      await lead.update({ 
        lastContactedAt: activity.activityDate,
      });
    }

    // Schedule follow-up if specified in metadata
    if (data.metadata?.nextFollowUpDate) {
      await this.scheduleFollowUp(
        lead.id,
        data.metadata.nextFollowUpDate,
        data.performedBy,
      );
    }

    // Emit event for real-time updates
    this.eventEmitter.emit('lead.activity.created', {
      activity,
      lead,
      performedBy: data.performedBy,
    });

    // Trigger score recalculation for engagement activities
    if (this.isEngagementActivity(data.type as ActivityType)) {
      await this.leadsQueue.add('score-calculation', {
        leadId: lead.id,
        lead,
        reason: 'New engagement activity',
      });
    }

    // Invalidate cache
    await this.cacheService.delete(`lead:activities:${data.leadId}:*`);

    return activity;
  }

  async bulkCreateActivities(activities: CreateActivityDto[]): Promise<LeadActivity[]> {
    const createdActivities = [];
    
    // Group activities by lead for batch processing
    const activitiesByLead = activities.reduce((acc, activity) => {
      if (!acc[activity.leadId]) {
        acc[activity.leadId] = [];
      }
      acc[activity.leadId].push(activity);
      return acc;
    }, {} as Record<string, CreateActivityDto[]>);

    // Process each lead's activities
    for (const [leadId, leadActivities] of Object.entries(activitiesByLead)) {
      const lead = await this.leadModel.findByPk(leadId);
      if (!lead) continue;

      const created = await this.activityModel.bulkCreate(
        leadActivities.map(activity => ({
          ...activity,
          activityDate: activity.activityDate || new Date(),
        })),
      );

      createdActivities.push(...created);

      // Update last contacted date
      const latestContactActivity = leadActivities
        .filter(a => this.isContactActivity(a.type as ActivityType))
        .sort((a, b) => {
          const dateA = a.activityDate || new Date();
          const dateB = b.activityDate || new Date();
          return dateB.getTime() - dateA.getTime();
        })[0];

      if (latestContactActivity) {
        await lead.update({
          lastContactedAt: latestContactActivity.activityDate || new Date(),
        });
      }
    }

    // Invalidate cache for affected leads
    for (const leadId of Object.keys(activitiesByLead)) {
      await this.cacheService.delete(`lead:activities:${leadId}:*`);
    }

    return createdActivities;
  }

  async getLeadActivities(
    leadId: string,
    limit: number = 20,
    offset: number = 0,
  ): Promise<LeadActivity[]> {
    // Check cache
    const cacheKey = `lead:activities:${leadId}:${limit}:${offset}`;
    const cached = await this.cacheService.get(cacheKey);
    if (cached) return cached;

    const activities = await this.activityModel.findAll({
      where: { leadId },
      include: [
        { model: User, as: 'performer' },
      ],
      order: [['activityDate', 'DESC'], ['createdAt', 'DESC']],
      limit,
      offset,
    });

    // Cache for 5 minutes
    await this.cacheService.set(cacheKey, activities, 300);

    return activities;
  }

  async getActivitiesByFilter(
    filters: ActivityFilters,
    page: number = 1,
    limit: number = 20,
  ): Promise<{
    data: LeadActivity[];
    total: number;
    page: number;
    pages: number;
  }> {
    const where: WhereOptions = {};
    const offset = (page - 1) * limit;

    if (filters.leadId) where.leadId = filters.leadId;
    if (filters.type) where.type = filters.type;
    if (filters.performedBy) where.performedBy = filters.performedBy;
    if (filters.isAutomated !== undefined) where.isAutomated = filters.isAutomated;

    if (filters.startDate || filters.endDate) {
      where.activityDate = {};
      if (filters.startDate) where.activityDate[Op.gte] = filters.startDate;
      if (filters.endDate) where.activityDate[Op.lte] = filters.endDate;
    }

    const { count, rows } = await this.activityModel.findAndCountAll({
      where,
      include: [
        { model: Lead },
        { model: User, as: 'performer' },
      ],
      order: [['activityDate', 'DESC']],
      limit,
      offset,
      distinct: true,
    });

    return {
      data: rows,
      total: count,
      page,
      pages: Math.ceil(count / limit),
    };
  }

  async logEmailActivity(
    leadId: string,
    emailData: {
      subject: string;
      body?: string;
      threadId?: string;
      direction: 'inbound' | 'outbound';
      performedBy?: string;
    },
  ): Promise<LeadActivity> {
    return this.createActivity({
      leadId,
      type: ActivityType.EMAIL,
      title: `Email: ${emailData.subject}`,
      description: emailData.body?.substring(0, 500),
      metadata: {
        emailThreadId: emailData.threadId,
        direction: emailData.direction,
      },
      performedBy: emailData.performedBy,
      isAutomated: false,
    });
  }

  async logCallActivity(
    leadId: string,
    callData: {
      duration: number; // in minutes
      outcome?: string;
      notes?: string;
      phoneNumber?: string;
      performedBy: string;
    },
  ): Promise<LeadActivity> {
    return this.createActivity({
      leadId,
      type: ActivityType.CALL,
      title: `Call - ${callData.duration} minutes`,
      description: callData.notes,
      metadata: {
        duration: callData.duration,
        outcome: callData.outcome,
        phoneNumber: callData.phoneNumber,
      },
      performedBy: callData.performedBy,
      isAutomated: false,
    });
  }

  async logMeetingActivity(
    leadId: string,
    meetingData: {
      title: string;
      duration: number; // in minutes
      attendees?: string[];
      notes?: string;
      meetingLink?: string;
      performedBy: string;
      meetingDate?: Date;
    },
  ): Promise<LeadActivity> {
    return this.createActivity({
      leadId,
      type: ActivityType.MEETING,
      title: `Meeting: ${meetingData.title}`,
      description: meetingData.notes,
      metadata: {
        duration: meetingData.duration,
        attendees: meetingData.attendees,
        meetingLink: meetingData.meetingLink,
      },
      performedBy: meetingData.performedBy,
      activityDate: meetingData.meetingDate,
      isAutomated: false,
    });
  }

  async logChatbotInteraction(
    leadId: string,
    interactionData: {
      conversationId: string;
      summary?: string;
      intent?: string;
      sentiment?: string;
    },
  ): Promise<LeadActivity> {
    return this.createActivity({
      leadId,
      type: ActivityType.CHATBOT_INTERACTION,
      title: 'Chatbot Interaction',
      description: interactionData.summary,
      metadata: {
        chatbotConversationId: interactionData.conversationId,
        intent: interactionData.intent,
        sentiment: interactionData.sentiment,
      },
      isAutomated: true,
    });
  }

  async scheduleFollowUp(
    leadId: string,
    followUpDate: Date,
    assignedTo: string,
  ): Promise<void> {
    // Update lead with next follow-up date
    await this.leadModel.update(
      { nextFollowUpAt: followUpDate },
      { where: { id: leadId } },
    );

    // Calculate delay for the reminder
    const delay = followUpDate.getTime() - Date.now();
    
    if (delay > 0) {
      // Schedule a job to send reminder
      await this.leadsQueue.add(
        'send-follow-up-reminder',
        {
          leadId,
          userId: assignedTo,
          followUpDate,
        },
        { delay },
      );

      // Create a task activity
      await this.createActivity({
        leadId,
        type: ActivityType.TASK,
        title: 'Follow-up scheduled',
        description: `Follow-up scheduled for ${followUpDate.toISOString()}`,
        metadata: {
          nextAction: 'follow-up',
          scheduledDate: followUpDate,
        },
        performedBy: assignedTo,
        isAutomated: false,
      });
    }
  }

  async getActivityTimeline(
    leadId: string,
    days: number = 30,
  ): Promise<{
    timeline: any[];
    summary: {
      totalActivities: number;
      byType: Record<string, number>;
      avgResponseTime: number;
      lastContact: Date | null;
    };
  }> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const activities = await this.activityModel.findAll({
      where: {
        leadId,
        activityDate: {
          [Op.gte]: startDate,
        },
      },
      order: [['activityDate', 'DESC']],
      include: [{ model: User, as: 'performer' }],
    });

    // Group activities by date
    const timeline = activities.reduce((acc, activity) => {
      const date = activity.activityDate.toISOString().split('T')[0];
      if (!acc[date]) {
        acc[date] = [];
      }
      acc[date].push(activity);
      return acc;
    }, {} as Record<string, LeadActivity[]>);

    // Calculate summary statistics
    const byType = activities.reduce((acc, activity) => {
      acc[activity.type] = (acc[activity.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const contactActivities = activities.filter(a => 
      this.isContactActivity(a.type as ActivityType)
    );

    const lastContact = contactActivities.length > 0 
      ? contactActivities[0].activityDate 
      : null;

    // Calculate average response time (simplified)
    const responseTimes = this.calculateResponseTimes(activities);
    const avgResponseTime = responseTimes.length > 0
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      : 0;

    return {
      timeline: Object.entries(timeline).map(([date, activities]) => ({
        date,
        activities,
      })),
      summary: {
        totalActivities: activities.length,
        byType,
        avgResponseTime,
        lastContact,
      },
    };
  }

  async getTeamActivityReport(
    teamId?: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<any> {
    const where: WhereOptions = {};
    
    if (startDate || endDate) {
      where.activityDate = {};
      if (startDate) where.activityDate[Op.gte] = startDate;
      if (endDate) where.activityDate[Op.lte] = endDate;
    }

    const activities = await this.activityModel.findAll({
      where,
      include: [
        { model: User, as: 'performer' },
        { model: Lead },
      ],
      attributes: [
        'type',
        'performedBy',
        [this.activityModel.sequelize.fn('COUNT', '*'), 'count'],
        [this.activityModel.sequelize.fn('DATE', this.activityModel.sequelize.col('activity_date')), 'date'],
      ],
      group: ['type', 'performedBy', 'date'],
      raw: true,
    });

    return {
      activities,
      summary: this.summarizeActivities(activities),
    };
  }

  private isEngagementActivity(type: ActivityType): boolean {
    return [
      ActivityType.EMAIL,
      ActivityType.CALL,
      ActivityType.MEETING,
      ActivityType.CHATBOT_INTERACTION,
      ActivityType.FORM_SUBMISSION,
    ].includes(type);
  }

  private isContactActivity(type: ActivityType): boolean {
    return [
      ActivityType.EMAIL,
      ActivityType.CALL,
      ActivityType.MEETING,
    ].includes(type);
  }

  private calculateResponseTimes(activities: LeadActivity[]): number[] {
    const times: number[] = [];
    
    for (let i = 0; i < activities.length - 1; i++) {
      const current = activities[i];
      const next = activities[i + 1];
      
      if (current.metadata?.direction === 'inbound' && 
          next.metadata?.direction === 'outbound') {
        const responseTime = 
          next.activityDate.getTime() - current.activityDate.getTime();
        times.push(responseTime / (1000 * 60)); // Convert to minutes
      }
    }
    
    return times;
  }

  private summarizeActivities(activities: any[]): any {
    const summary = {
      totalActivities: 0,
      byType: {} as Record<string, number>,
      byUser: {} as Record<string, number>,
      byDate: {} as Record<string, number>,
    };

    activities.forEach((activity) => {
      const count = parseInt(activity.count);
      summary.totalActivities += count;
      
      summary.byType[activity.type] = 
        (summary.byType[activity.type] || 0) + count;
      
      if (activity.performedBy) {
        summary.byUser[activity.performedBy] = 
          (summary.byUser[activity.performedBy] || 0) + count;
      }
      
      if (activity.date) {
        summary.byDate[activity.date] = 
          (summary.byDate[activity.date] || 0) + count;
      }
    });

    return summary;
  }

  async cleanupOldActivities(days: number = 90): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const result = await this.activityModel.destroy({
      where: {
        activityDate: {
          [Op.lt]: cutoffDate,
        },
        type: {
          [Op.notIn]: [
            ActivityType.STATUS_CHANGE,
            ActivityType.ASSIGNMENT_CHANGE,
          ],
        },
      },
    });

    return result;
  }
}