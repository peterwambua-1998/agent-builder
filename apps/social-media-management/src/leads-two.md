
## src/modules/leads/models/lead.model.ts

```javascript
import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
  HasMany,
  BeforeCreate,
  BeforeUpdate,
  Index,
} from 'sequelize-typescript';
import { User } from '../../users/models/user.model';
import { LeadActivity } from './lead-activity.model';
import { LeadScore } from './lead-score.model';

export enum LeadStatus {
  NEW = 'NEW',
  CONTACTED = 'CONTACTED',
  QUALIFIED = 'QUALIFIED',
  UNQUALIFIED = 'UNQUALIFIED',
  CONVERTED = 'CONVERTED',
  LOST = 'LOST',
}

export enum LeadSource {
  WEBSITE = 'WEBSITE',
  CHATBOT = 'CHATBOT',
  SOCIAL_MEDIA = 'SOCIAL_MEDIA',
  MANUAL = 'MANUAL',
  EMAIL = 'EMAIL',
  PHONE = 'PHONE',
  REFERRAL = 'REFERRAL',
}

export enum LeadPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

@Table({
  tableName: 'leads',
  timestamps: true,
  paranoid: true,
  indexes: [
    { fields: ['email'] },
    { fields: ['phone'] },
    { fields: ['status'] },
    { fields: ['assigned_to'] },
    { fields: ['created_at'] },
    { fields: ['score'] },
  ],
})
export class Lead extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
  })
  id: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  firstName: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  lastName: string;

  @Index
  @Column({
    type: DataType.STRING,
    allowNull: false,
    validate: {
      isEmail: true,
    },
  })
  email: string;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  phone: string;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  company: string;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  jobTitle: string;

  @Column({
    type: DataType.ENUM(...Object.values(LeadSource)),
    allowNull: false,
  })
  source: LeadSource;

  @Column({
    type: DataType.JSON,
    allowNull: true,
    defaultValue: {},
  })
  sourceMetadata: {
    chatbotConversationId?: string;
    formId?: string;
    socialMediaPlatform?: string;
    socialMediaProfileUrl?: string;
    referredBy?: string;
    landingPage?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
  };

  @Column({
    type: DataType.ENUM(...Object.values(LeadStatus)),
    defaultValue: LeadStatus.NEW,
  })
  status: LeadStatus;

  @Column({
    type: DataType.ENUM(...Object.values(LeadPriority)),
    defaultValue: LeadPriority.MEDIUM,
  })
  priority: LeadPriority;

  @Column({
    type: DataType.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 100,
    },
  })
  score: number;

  // BANT Model Fields
  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: true,
  })
  budget: number;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  authority: string; // Decision-making level

  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  need: string;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  timeline: Date;

  @Column({
    type: DataType.JSON,
    allowNull: true,
    defaultValue: {},
  })
  bantScore: {
    budget: number;
    authority: number;
    need: number;
    timeline: number;
    overall: number;
  };

  @Column({
    type: DataType.JSON,
    allowNull: true,
    defaultValue: [],
  })
  tags: string[];

  @Column({
    type: DataType.JSON,
    allowNull: true,
    defaultValue: [],
  })
  products: string[]; // Products of interest

  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  notes: string;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    allowNull: true,
  })
  assignedTo: string;

  @BelongsTo(() => User, 'assignedTo')
  assignedUser: User;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    allowNull: true,
  })
  createdBy: string;

  @BelongsTo(() => User, 'createdBy')
  creator: User;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  lastContactedAt: Date;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  nextFollowUpAt: Date;

  @Column({
    type: DataType.JSON,
    allowNull: true,
    defaultValue: {},
  })
  customFields: Record<string, any>;

  @HasMany(() => LeadActivity)
  activities: LeadActivity[];

  @HasMany(() => LeadScore)
  scoreHistory: LeadScore[];

  @BeforeCreate
  @BeforeUpdate
  static async calculateOverallScore(instance: Lead) {
    if (instance.bantScore) {
      const weights = {
        budget: 0.3,
        authority: 0.25,
        need: 0.25,
        timeline: 0.2,
      };
      
      instance.bantScore.overall = 
        (instance.bantScore.budget * weights.budget) +
        (instance.bantScore.authority * weights.authority) +
        (instance.bantScore.need * weights.need) +
        (instance.bantScore.timeline * weights.timeline);
      
      instance.score = Math.round(instance.bantScore.overall);
    }
  }
}
```

## src/modules/leads/models/lead-activity.model.ts
```javascript
import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Lead } from './lead.model';
import { User } from '../../users/models/user.model';

export enum ActivityType {
  EMAIL = 'EMAIL',
  CALL = 'CALL',
  MEETING = 'MEETING',
  NOTE = 'NOTE',
  TASK = 'TASK',
  CHATBOT_INTERACTION = 'CHATBOT_INTERACTION',
  FORM_SUBMISSION = 'FORM_SUBMISSION',
  STATUS_CHANGE = 'STATUS_CHANGE',
  ASSIGNMENT_CHANGE = 'ASSIGNMENT_CHANGE',
  SCORE_CHANGE = 'SCORE_CHANGE',
}

@Table({
  tableName: 'lead_activities',
  timestamps: true,
  indexes: [
    { fields: ['lead_id', 'created_at'] },
    { fields: ['type'] },
    { fields: ['performed_by'] },
  ],
})
export class LeadActivity extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
  })
  id: string;

  @ForeignKey(() => Lead)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  leadId: string;

  @BelongsTo(() => Lead)
  lead: Lead;

  @Column({
    type: DataType.ENUM(...Object.values(ActivityType)),
    allowNull: false,
  })
  type: ActivityType;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  title: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  description: string;

  @Column({
    type: DataType.JSON,
    allowNull: true,
    defaultValue: {},
  })
  metadata: {
    duration?: number; // in minutes
    outcome?: string;
    nextAction?: string;
    attachments?: string[];
    chatbotConversationId?: string;
    emailThreadId?: string;
    meetingLink?: string;
    phoneNumber?: string;
    previousValue?: any;
    newValue?: any;
  };

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    allowNull: true,
  })
  performedBy: string;

  @BelongsTo(() => User)
  performer: User;

  @Column({
    type: DataType.DATE,
    defaultValue: DataType.NOW,
  })
  activityDate: Date;

  @Column({
    type: DataType.BOOLEAN,
    defaultValue: false,
  })
  isAutomated: boolean;
}
```

## src/modules/leads/models/lead-score.model.ts
```javascript
import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Lead } from './lead.model';

@Table({
  tableName: 'lead_scores',
  timestamps: true,
})
export class LeadScore extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
  })
  id: string;

  @ForeignKey(() => Lead)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  leadId: string;

  @BelongsTo(() => Lead)
  lead: Lead;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  score: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  reason: string;

  @Column({
    type: DataType.JSON,
    allowNull: true,
  })
  factors: {
    engagement: number;
    demographic: number;
    behavioral: number;
    bant: number;
  };

  @Column({
    type: DataType.JSON,
    allowNull: true,
  })
  aiInsights: {
    confidence: number;
    recommendations: string[];
    riskFactors: string[];
  };
}
```

## src/modules/leads/dto/create-lead.dto.ts
```javascript
import {
  IsString,
  IsEmail,
  IsOptional,
  IsEnum,
  IsArray,
  IsNumber,
  IsDate,
  ValidateNested,
  IsUUID,
  Min,
  Max,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeadSource, LeadStatus, LeadPriority } from '../models/lead.model';

export class CreateLeadDto {
  @ApiProperty()
  @IsString()
  firstName: string;

  @ApiProperty()
  @IsString()
  lastName: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  company?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  jobTitle?: string;

  @ApiProperty({ enum: LeadSource })
  @IsEnum(LeadSource)
  source: LeadSource;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  sourceMetadata?: Record<string, any>;

  @ApiPropertyOptional({ enum: LeadStatus })
  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @ApiPropertyOptional({ enum: LeadPriority })
  @IsOptional()
  @IsEnum(LeadPriority)
  priority?: LeadPriority;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  budget?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  authority?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  need?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  timeline?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  products?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  assignedTo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  customFields?: Record<string, any>;
}
```

## src/modules/leads/dto/update-lead.dto.ts
```javascript
import { PartialType } from '@nestjs/swagger';
import { CreateLeadDto } from './create-lead.dto';

export class UpdateLeadDto extends PartialType(CreateLeadDto) {}

// src/modules/leads/dto/lead-filters.dto.ts
export class LeadFiltersDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(LeadSource)
  source?: LeadSource;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(LeadPriority)
  priority?: LeadPriority;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  assignedTo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  minScore?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  maxScore?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  createdAfter?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  createdBefore?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number = 10;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}

```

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

## src/modules/leads/services/lead.service.ts
```javascript
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions, Includeable } from 'sequelize';
import { Lead, LeadStatus } from '../models/lead.model';
import { LeadActivity } from '../models/lead-activity.model';
import { User } from '../../users/models/user.model';
import { CreateLeadDto } from '../dto/create-lead.dto';
import { UpdateLeadDto } from '../dto/update-lead.dto';
import { LeadFiltersDto } from '../dto/lead-filters.dto';
import { LeadScoringService } from './lead-scoring.service';
import { LeadAssignmentService } from './lead-assignment.service';
import { LeadActivityService } from './lead-activity.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CacheService } from '../../shared/services/cache.service';

@Injectable()
export class LeadService {
  constructor(
    @InjectModel(Lead)
    private readonly leadModel: typeof Lead,
    private readonly scoringService: LeadScoringService,
    private readonly assignmentService: LeadAssignmentService,
    private readonly activityService: LeadActivityService,
    private readonly eventEmitter: EventEmitter2,
    private readonly cacheService: CacheService,
  ) {}

  async create(createLeadDto: CreateLeadDto, userId: string): Promise<Lead> {
    const existingLead = await this.leadModel.findOne({
      where: { email: createLeadDto.email },
      paranoid: false,
    });

    if (existingLead && !existingLead.deletedAt) {
      throw new BadRequestException('Lead with this email already exists');
    }

    if (existingLead && existingLead.deletedAt) {
      // Restore deleted lead
      await existingLead.restore();
      await existingLead.update(createLeadDto);
      return existingLead;
    }

    const lead = await this.leadModel.create({
      ...createLeadDto,
      createdBy: userId,
    });

    // Auto-assign if not specified
    if (!lead.assignedTo) {
      const assignedUserId = await this.assignmentService.autoAssignLead(lead);
      if (assignedUserId) {
        await lead.update({ assignedTo: assignedUserId });
      }
    }

    // Calculate initial score
    await this.scoringService.calculateAndUpdateScore(lead);

    // Create initial activity
    await this.activityService.createActivity({
      leadId: lead.id,
      type: 'STATUS_CHANGE',
      title: 'Lead Created',
      description: `Lead created from ${lead.source}`,
      performedBy: userId,
      isAutomated: false,
    });

    // Emit event for real-time updates
    this.eventEmitter.emit('lead.created', { lead, userId });

    // Invalidate cache
    await this.cacheService.delete('leads:list:*');

    return lead.reload({
      include: [
        { model: User, as: 'assignedUser' },
        { model: User, as: 'creator' },
      ],
    });
  }

  async findAll(filters: LeadFiltersDto): Promise<{
    data: Lead[];
    total: number;
    page: number;
    pages: number;
  }> {
    const { page, limit, sortBy, sortOrder, ...filterParams } = filters;
    const offset = (page - 1) * limit;

    const where: WhereOptions = {};
    const include: Includeable[] = [
      { model: User, as: 'assignedUser' },
      { model: User, as: 'creator' },
    ];

    // Build where conditions
    if (filterParams.status) where.status = filterParams.status;
    if (filterParams.source) where.source = filterParams.source;
    if (filterParams.priority) where.priority = filterParams.priority;
    if (filterParams.assignedTo) where.assignedTo = filterParams.assignedTo;

    if (filterParams.minScore !== undefined || filterParams.maxScore !== undefined) {
      where.score = {};
      if (filterParams.minScore !== undefined) where.score[Op.gte] = filterParams.minScore;
      if (filterParams.maxScore !== undefined) where.score[Op.lte] = filterParams.maxScore;
    }

    if (filterParams.createdAfter || filterParams.createdBefore) {
      where.createdAt = {};
      if (filterParams.createdAfter) where.createdAt[Op.gte] = filterParams.createdAfter;
      if (filterParams.createdBefore) where.createdAt[Op.lte] = filterParams.createdBefore;
    }

    if (filterParams.tags && filterParams.tags.length > 0) {
      where.tags = { [Op.contains]: filterParams.tags };
    }

    if (filterParams.search) {
      where[Op.or] = [
        { firstName: { [Op.iLike]: `%${filterParams.search}%` } },
        { lastName: { [Op.iLike]: `%${filterParams.search}%` } },
        { email: { [Op.iLike]: `%${filterParams.search}%` } },
        { company: { [Op.iLike]: `%${filterParams.search}%` } },
      ];
    }

    // Check cache
    const cacheKey = `leads:list:${JSON.stringify({ where, offset, limit, sortBy, sortOrder })}`;
    const cached = await this.cacheService.get(cacheKey);
    if (cached) return cached;

    const { count, rows } = await this.leadModel.findAndCountAll({
      where,
      include,
      offset,
      limit,
      order: [[sortBy, sortOrder]],
      distinct: true,
    });

    const result = {
      data: rows,
      total: count,
      page,
      pages: Math.ceil(count / limit),
    };

    // Cache for 5 minutes
    await this.cacheService.set(cacheKey, result, 300);

    return result;
  }

  async findOne(id: string): Promise<Lead> {
    const lead = await this.leadModel.findByPk(id, {
      include: [
        { model: User, as: 'assignedUser' },
        { model: User, as: 'creator' },
        { 
          model: LeadActivity,
          limit: 10,
          order: [['createdAt', 'DESC']],
        },
      ],
    });

    if (!lead) {
      throw new NotFoundException(`Lead with ID ${id} not found`);
    }

    return lead;
  }

  async update(id: string, updateLeadDto: UpdateLeadDto, userId: string): Promise<Lead> {
    const lead = await this.findOne(id);
    const previousStatus = lead.status;
    const previousAssignee = lead.assignedTo;

    await lead.update(updateLeadDto);

    // Track status change
    if (updateLeadDto.status && updateLeadDto.status !== previousStatus) {
      await this.activityService.createActivity({
        leadId: id,
        type: 'STATUS_CHANGE',
        title: 'Status Updated',
        description: `Status changed from ${previousStatus} to ${updateLeadDto.status}`,
        metadata: {
          previousValue: previousStatus,
          newValue: updateLeadDto.status,
        },
        performedBy: userId,
      });
    }

    // Track assignment change
    if (updateLeadDto.assignedTo && updateLeadDto.assignedTo !== previousAssignee) {
      await this.activityService.createActivity({
        leadId: id,
        type: 'ASSIGNMENT_CHANGE',
        title: 'Lead Reassigned',
        description: 'Lead assigned to new user',
        metadata: {
          previousValue: previousAssignee,
          newValue: updateLeadDto.assignedTo,
        },
        performedBy: userId,
      });
    }

    // Recalculate score if BANT fields updated
    if (updateLeadDto.budget || updateLeadDto.authority || 
        updateLeadDto.need || updateLeadDto.timeline) {
      await this.scoringService.calculateAndUpdateScore(lead);
    }

    // Emit update event
    this.eventEmitter.emit('lead.updated', { lead, userId, changes: updateLeadDto });

    // Invalidate cache
    await this.cacheService.delete(`leads:*`);

    return lead.reload();
  }

  async remove(id: string, userId: string): Promise<void> {
    const lead = await this.findOne(id);
    await lead.destroy();

    // Emit delete event
    this.eventEmitter.emit('lead.deleted', { leadId: id, userId });

    // Invalidate cache
    await this.cacheService.delete('leads:*');
  }

  async bulkAssign(leadIds: string[], assignToId: string, userId: string): Promise<void> {
    await this.leadModel.update(
      { assignedTo: assignToId },
      { where: { id: leadIds } }
    );

    // Create activities for each lead
    const activities = leadIds.map(leadId => ({
      leadId,
      type: 'ASSIGNMENT_CHANGE',
      title: 'Bulk Assignment',
      description: 'Lead assigned via bulk operation',
      performedBy: userId,
    }));

    await this.activityService.bulkCreateActivities(activities);

    // Emit event
    this.eventEmitter.emit('leads.bulk.assigned', { leadIds, assignToId, userId });

    // Invalidate cache
    await this.cacheService.delete('leads:*');
  }

  async getLeadStats(userId?: string): Promise<any> {
    const where: WhereOptions = userId ? { assignedTo: userId } : {};

    const [
      totalLeads,
      newLeads,
      qualifiedLeads,
      convertedLeads,
      avgScore,
      leadsBySource,
      leadsByStatus,
    ] = await Promise.all([
      this.leadModel.count({ where }),
      this.leadModel.count({ where: { ...where, status: LeadStatus.NEW } }),
      this.leadModel.count({ where: { ...where, status: LeadStatus.QUALIFIED } }),
      this.leadModel.count({ where: { ...where, status: LeadStatus.CONVERTED } }),
      this.leadModel.findOne({
        where,
        attributes: [[this.leadModel.sequelize.fn('AVG', this.leadModel.sequelize.col('score')), 'avgScore']],
        raw: true,
      }),
      this.leadModel.findAll({
        where,
        attributes: [
          'source',
          [this.leadModel.sequelize.fn('COUNT', '*'), 'count'],
        ],
        group: ['source'],
        raw: true,
      }),
      this.leadModel.findAll({
        where,
        attributes: [
          'status',
          [this.leadModel.sequelize.fn('COUNT', '*'), 'count'],
        ],
        group: ['status'],
        raw: true,
      }),
    ]);

    return {
      totalLeads,
      newLeads,
      qualifiedLeads,
      convertedLeads,
      avgScore: avgScore?.avgScore || 0,
      leadsBySource,
      leadsByStatus,
      conversionRate: totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0,
    };
  }
}
```


## src/modules/shared/ai/ai.service.ts
```javascript
import { Injectable } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StructuredOutputParser } from 'langchain/output_parsers';
import { z } from 'zod';
import { ConfigService } from '@nestjs/config';
import { Lead } from '../../leads/models/lead.model';

@Injectable()
export class AiService {
  private model: ChatOpenAI;

  constructor(private readonly configService: ConfigService) {
    this.model = new ChatOpenAI({
      openAIApiKey: this.configService.get('OPENAI_API_KEY'),
      modelName: 'gpt-4',
      temperature: 0.7,
    });
  }

  async analyzeLeadQuality(lead: Lead): Promise<any> {
    const parser = StructuredOutputParser.fromZodSchema(
      z.object({
        confidence: z.number().min(0).max(100),
        recommendations: z.array(z.string()),
        riskFactors: z.array(z.string()),
        nextBestActions: z.array(z.string()),
        estimatedConversionProbability: z.number().min(0).max(100),
      }),
    );

    const formatInstructions = parser.getFormatInstructions();

    const prompt = new PromptTemplate({
      template: `
        Analyze the following lead information and provide insights:
        
        Lead Information:
        - Name: {firstName} {lastName}
        - Email: {email}
        - Company: {company}
        - Job Title: {jobTitle}
        - Source: {source}
        - Budget: {budget}
        - Authority: {authority}
        - Need: {need}
        - Timeline: {timeline}
        - Current Score: {score}
        - Tags: {tags}
        - Products of Interest: {products}
        
        Provide a comprehensive analysis including confidence score (0-100), 
        recommendations for engagement, potential risk factors, next best actions,
        and estimated conversion probability.
        
        {format_instructions}
      `,
      inputVariables: [
        'firstName', 'lastName', 'email', 'company', 'jobTitle',
        'source', 'budget', 'authority', 'need', 'timeline',
        'score', 'tags', 'products',
      ],
      partialVariables: { format_instructions: formatInstructions },
    });

    const input = await prompt.format({
      firstName: lead.firstName,
      lastName: lead.lastName,
      email: lead.email,
      company: lead.company || 'N/A',
      jobTitle: lead.jobTitle || 'N/A',
      source: lead.source,
      budget: lead.budget || 'N/A',
      authority: lead.authority || 'N/A',
      need: lead.need || 'N/A',
      timeline: lead.timeline || 'N/A',
      score: lead.score,
      tags: lead.tags?.join(', ') || 'None',
      products: lead.products?.join(', ') || 'None',
    });

    const response = await this.model.invoke(input);
    return parser.parse(response.content as string);
  }

  async suggestLeadQualification(lead: Lead): Promise<{
    isQualified: boolean;
    qualificationScore: number;
    reasons: string[];
    missingInformation: string[];
  }> {
    const parser = StructuredOutputParser.fromZodSchema(
      z.object({
        isQualified: z.boolean(),
        qualificationScore: z.number().min(0).max(100),
        reasons: z.array(z.string()),
        missingInformation: z.array(z.string()),
      }),
    );

    const prompt = new PromptTemplate({
      template: `
        Based on the BANT qualification model, analyze this lead:
        
        Budget: {budget}
        Authority: {authority}
        Need: {need}
        Timeline: {timeline}
        
        Additional Information:
        - Company: {company}
        - Job Title: {jobTitle}
        - Products of Interest: {products}
        
        Determine if this lead should be qualified, provide a qualification score,
        explain the reasoning, and identify any missing critical information.
        
        {format_instructions}
      `,
      inputVariables: ['budget', 'authority', 'need', 'timeline', 'company', 'jobTitle', 'products'],
      partialVariables: { format_instructions: parser.getFormatInstructions() },
    });

    const input = await prompt.format({
      budget: lead.budget || 'Unknown',
      authority: lead.authority || 'Unknown',
      need: lead.need || 'Unknown',
      timeline: lead.timeline || 'Unknown',
      company: lead.company || 'Unknown',
      jobTitle: lead.jobTitle || 'Unknown',
      products: lead.products?.join(', ') || 'None',
    });

    const response = await this.model.invoke(input);
    return parser.parse(response.content as string);
  }

  async generateFollowUpStrategy(lead: Lead, activities: any[]): Promise<{
    strategy: string;
    suggestedActions: string[];
    bestTimeToContact: string;
    messagingTips: string[];
  }> {
    const parser = StructuredOutputParser.fromZodSchema(
      z.object({
        strategy: z.string(),
        suggestedActions: z.array(z.string()),
        bestTimeToContact: z.string(),
        messagingTips: z.array(z.string()),
      }),
    );

    const recentActivities = activities
      .slice(0, 5)
      .map(a => `${a.type}: ${a.title}`)
      .join('\n');

    const prompt = new PromptTemplate({
      template: `
        Create a follow-up strategy for this lead:
        
        Lead Status: {status}
        Lead Score: {score}
        Last Contact: {lastContact}
        Products of Interest: {products}
        
        Recent Activities:
        {activities}
        
        Generate a personalized follow-up strategy including suggested actions,
        best time to contact, and messaging tips.
        
        {format_instructions}
      `,
      inputVariables: ['status', 'score', 'lastContact', 'products', 'activities'],
      partialVariables: { format_instructions: parser.getFormatInstructions() },
    });

    const input = await prompt.format({
      status: lead.status,
      score: lead.score.toString(),
      lastContact: lead.lastContactedAt?.toISOString() || 'Never',
      products: lead.products?.join(', ') || 'None',
      activities: recentActivities || 'No recent activities',
    });

    const response = await this.model.invoke(input);
    return parser.parse(response.content as string);
  }
}
```


## src/modules/leads/controllers/lead.controller.ts
```javascript
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  HttpStatus,
  HttpCode,
  ParseUUIDPipe,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { LeadService } from '../services/lead.service';
import { LeadActivityService } from '../services/lead-activity.service';
import { LeadScoringService } from '../services/lead-scoring.service';
import { LeadAssignmentService } from '../services/lead-assignment.service';
import { CreateLeadDto } from '../dto/create-lead.dto';
import { UpdateLeadDto } from '../dto/update-lead.dto';
import { LeadFiltersDto } from '../dto/lead-filters.dto';
import { CreateActivityDto } from '../dto/create-activity.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { AiService } from '../../shared/ai/ai.service';

@ApiTags('leads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(ClassSerializerInterceptor)
@Controller('leads')
export class LeadController {
  constructor(
    private readonly leadService: LeadService,
    private readonly activityService: LeadActivityService,
    private readonly scoringService: LeadScoringService,
    private readonly assignmentService: LeadAssignmentService,
    private readonly aiService: AiService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new lead' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Lead created successfully' })
  async create(@Body() createLeadDto: CreateLeadDto, @Req() req: any) {
    return this.leadService.create(createLeadDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all leads with filters' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Leads retrieved successfully' })
  async findAll(@Query() filters: LeadFiltersDto) {
    return this.leadService.findAll(filters);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get lead statistics' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Statistics retrieved successfully' })
  async getStats(@Req() req: any, @Query('userId') userId?: string) {
    return this.leadService.getLeadStats(userId || req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a lead by ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lead retrieved successfully' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.leadService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a lead' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lead updated successfully' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateLeadDto: UpdateLeadDto,
    @Req() req: any,
  ) {
    return this.leadService.update(id, updateLeadDto, req.user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a lead' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Lead deleted successfully' })
  @Roles('ADMIN', 'MANAGER')
  async remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    await this.leadService.remove(id, req.user.id);
  }

  @Post(':id/activities')
  @ApiOperation({ summary: 'Add activity to a lead' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Activity created successfully' })
  async addActivity(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() createActivityDto: CreateActivityDto,
    @Req() req: any,
  ) {
    return this.activityService.createActivity({
      ...createActivityDto,
      leadId: id,
      performedBy: req.user.id,
    });
  }

  @Get(':id/activities')
  @ApiOperation({ summary: 'Get lead activities' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Activities retrieved successfully' })
  async getActivities(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('limit') limit: number = 20,
    @Query('offset') offset: number = 0,
  ) {
    return this.activityService.getLeadActivities(id, limit, offset);
  }

  @Post(':id/score/recalculate')
  @ApiOperation({ summary: 'Recalculate lead score' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Score recalculated successfully' })
  async recalculateScore(@Param('id', ParseUUIDPipe) id: string) {
    const lead = await this.leadService.findOne(id);
    return this.scoringService.calculateAndUpdateScore(lead);
  }

  @Get(':id/ai-insights')
  @ApiOperation({ summary: 'Get AI insights for a lead' })
  @ApiResponse({ status: HttpStatus.OK, description: 'AI insights retrieved successfully' })
  async getAiInsights(@Param('id', ParseUUIDPipe) id: string) {
    const lead = await this.leadService.findOne(id);
    const [quality, qualification, activities] = await Promise.all([
      this.aiService.analyzeLeadQuality(lead),
      this.aiService.suggestLeadQualification(lead),
      this.activityService.getLeadActivities(id, 10, 0),
    ]);
    
    const followUpStrategy = await this.aiService.generateFollowUpStrategy(lead, activities);
    
    return {
      quality,
      qualification,
      followUpStrategy,
    };
  }

  @Post('bulk/assign')
  @ApiOperation({ summary: 'Bulk assign leads' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Leads assigned successfully' })
  @Roles('ADMIN', 'MANAGER')
  async bulkAssign(
    @Body() body: { leadIds: string[]; assignToId: string },
    @Req() req: any,
  ) {
    await this.leadService.bulkAssign(body.leadIds, body.assignToId, req.user.id);
    return { message: 'Leads assigned successfully' };
  }

  @Post('import')
  @ApiOperation({ summary: 'Import leads from CSV' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Leads imported successfully' })
  @Roles('ADMIN', 'MANAGER')
  async importLeads(@Body() body: { leads: CreateLeadDto[] }, @Req() req: any) {
    const results = await Promise.allSettled(
      body.leads.map(leadDto => this.leadService.create(leadDto, req.user.id))
    );
    
    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;
    
    return {
      message: `Import completed. ${successful} succeeded, ${failed} failed.`,
      successful,
      failed,
    };
  }
}