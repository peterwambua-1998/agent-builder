// ===== DATABASE MODELS =====

// models/lead.model.ts
import { Column, Model, Table, DataType, HasMany, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { LeadActivity } from './lead-activity.model';
import { User } from './user.model';

export enum LeadSource {
  CHATBOT = 'chatbot',
  WEBSITE_FORM = 'website_form',
  SOCIAL_MEDIA = 'social_media',
  MANUAL_ENTRY = 'manual_entry'
}

export enum LeadStatus {
  NEW = 'new',
  CONTACTED = 'contacted',
  QUALIFIED = 'qualified',
  PROPOSAL = 'proposal',
  NEGOTIATION = 'negotiation',
  CLOSED_WON = 'closed_won',
  CLOSED_LOST = 'closed_lost'
}

export enum BANTScore {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

@Table({
  tableName: 'leads',
  timestamps: true,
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
  })
  phone: string;

  @Column({
    type: DataType.STRING,
  })
  company: string;

  @Column({
    type: DataType.STRING,
  })
  jobTitle: string;

  @Column({
    type: DataType.ENUM(...Object.values(LeadSource)),
    allowNull: false,
  })
  source: LeadSource;

  @Column({
    type: DataType.ENUM(...Object.values(LeadStatus)),
    defaultValue: LeadStatus.NEW,
  })
  status: LeadStatus;

  @Column({
    type: DataType.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 100,
    },
  })
  score: number;

  // BANT Scoring
  @Column({
    type: DataType.ENUM(...Object.values(BANTScore)),
  })
  budget: BANTScore;

  @Column({
    type: DataType.ENUM(...Object.values(BANTScore)),
  })
  authority: BANTScore;

  @Column({
    type: DataType.ENUM(...Object.values(BANTScore)),
  })
  need: BANTScore;

  @Column({
    type: DataType.ENUM(...Object.values(BANTScore)),
  })
  timeline: BANTScore;

  @Column({
    type: DataType.TEXT,
  })
  notes: string;

  @Column({
    type: DataType.JSON,
  })
  metadata: any;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
  })
  assignedToId: string;

  @BelongsTo(() => User)
  assignedTo: User;

  @Column({
    type: DataType.DATE,
  })
  nextFollowUp: Date;

  @HasMany(() => LeadActivity)
  activities: LeadActivity[];

  @Column({
    type: DataType.DATE,
  })
  lastContactedAt: Date;
}

// models/lead-activity.model.ts
import { Column, Model, Table, DataType, BelongsTo, ForeignKey } from 'sequelize-typescript';
import { Lead } from './lead.model';
import { User } from './user.model';

export enum ActivityType {
  CALL = 'call',
  EMAIL = 'email',
  MEETING = 'meeting',
  NOTE = 'note',
  CHATBOT_INTERACTION = 'chatbot_interaction',
  STATUS_CHANGE = 'status_change'
}

@Table({
  tableName: 'lead_activities',
  timestamps: true,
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

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
  })
  userId: string;

  @BelongsTo(() => User)
  user: User;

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
  })
  description: string;

  @Column({
    type: DataType.JSON,
  })
  metadata: any;

  @Column({
    type: DataType.DATE,
  })
  scheduledAt: Date;

  @Column({
    type: DataType.BOOLEAN,
    defaultValue: false,
  })
  isCompleted: boolean;
}

// ===== DTOs =====

// dto/create-lead.dto.ts
import { IsString, IsEmail, IsOptional, IsEnum, IsDateString, IsJSON } from 'class-validator';
import { LeadSource } from '../models/lead.model';

export class CreateLeadDto {
  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  company?: string;

  @IsOptional()
  @IsString()
  jobTitle?: string;

  @IsEnum(LeadSource)
  source: LeadSource;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsJSON()
  metadata?: any;

  @IsOptional()
  @IsString()
  assignedToId?: string;
}

// dto/update-lead.dto.ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateLeadDto } from './create-lead.dto';
import { IsOptional, IsEnum, IsInt, Min, Max, IsDateString } from 'class-validator';
import { LeadStatus, BANTScore } from '../models/lead.model';

export class UpdateLeadDto extends PartialType(CreateLeadDto) {
  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  score?: number;

  @IsOptional()
  @IsEnum(BANTScore)
  budget?: BANTScore;

  @IsOptional()
  @IsEnum(BANTScore)
  authority?: BANTScore;

  @IsOptional()
  @IsEnum(BANTScore)
  need?: BANTScore;

  @IsOptional()
  @IsEnum(BANTScore)
  timeline?: BANTScore;

  @IsOptional()
  @IsDateString()
  nextFollowUp?: Date;
}

// dto/create-activity.dto.ts
import { IsString, IsEnum, IsOptional, IsDateString, IsJSON, IsUUID } from 'class-validator';
import { ActivityType } from '../models/lead-activity.model';

export class CreateActivityDto {
  @IsUUID()
  leadId: string;

  @IsEnum(ActivityType)
  type: ActivityType;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsJSON()
  metadata?: any;

  @IsOptional()
  @IsDateString()
  scheduledAt?: Date;
}

// ===== SERVICES =====

// services/lead-scoring.service.ts
import { Injectable } from '@nestjs/common';
import { Lead, BANTScore } from '../models/lead.model';

@Injectable()
export class LeadScoringService {
  calculateBANTScore(budget: BANTScore, authority: BANTScore, need: BANTScore, timeline: BANTScore): number {
    const scoreMap = {
      [BANTScore.LOW]: 1,
      [BANTScore.MEDIUM]: 2,
      [BANTScore.HIGH]: 3,
    };

    const budgetScore = budget ? scoreMap[budget] : 0;
    const authorityScore = authority ? scoreMap[authority] : 0;
    const needScore = need ? scoreMap[need] : 0;
    const timelineScore = timeline ? scoreMap[timeline] : 0;

    const totalScore = budgetScore + authorityScore + needScore + timelineScore;
    const maxScore = 12;
    
    return Math.round((totalScore / maxScore) * 100);
  }

  calculateBehaviorScore(activities: any[]): number {
    let score = 0;
    
    // Score based on activity types and frequency
    activities.forEach(activity => {
      switch (activity.type) {
        case 'email':
          score += 5;
          break;
        case 'call':
          score += 10;
          break;
        case 'meeting':
          score += 15;
          break;
        case 'chatbot_interaction':
          score += 2;
          break;
      }
    });

    // Recent activity bonus
    const recentActivities = activities.filter(
      activity => new Date(activity.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );
    score += recentActivities.length * 3;

    return Math.min(score, 100);
  }

  async updateLeadScore(lead: Lead): Promise<number> {
    const bantScore = this.calculateBANTScore(lead.budget, lead.authority, lead.need, lead.timeline);
    const behaviorScore = this.calculateBehaviorScore(lead.activities || []);
    
    // Weighted average: 60% BANT, 40% behavior
    const finalScore = Math.round(bantScore * 0.6 + behaviorScore * 0.4);
    
    await lead.update({ score: finalScore });
    return finalScore;
  }
}

// services/lead-assignment.service.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Lead } from '../models/lead.model';
import { User } from '../models/user.model';

export enum AssignmentStrategy {
  EXPERTISE = 'expertise',
  ROUND_ROBIN = 'round_robin',
  MANUAL = 'manual'
}

@Injectable()
export class LeadAssignmentService {
  constructor(
    @InjectModel(Lead)
    private leadModel: typeof Lead,
    @InjectModel(User)
    private userModel: typeof User,
  ) {}

  async assignLead(leadId: string, strategy: AssignmentStrategy, options?: any): Promise<void> {
    const lead = await this.leadModel.findByPk(leadId);
    if (!lead) throw new Error('Lead not found');

    let assignedUserId: string;

    switch (strategy) {
      case AssignmentStrategy.EXPERTISE:
        assignedUserId = await this.assignByExpertise(lead, options?.productCategory);
        break;
      case AssignmentStrategy.ROUND_ROBIN:
        assignedUserId = await this.assignRoundRobin();
        break;
      case AssignmentStrategy.MANUAL:
        assignedUserId = options?.userId;
        break;
    }

    if (assignedUserId) {
      await lead.update({ assignedToId: assignedUserId });
    }
  }

  private async assignByExpertise(lead: Lead, productCategory?: string): Promise<string> {
    // Find users with expertise in the relevant product category
    const expertUsers = await this.userModel.findAll({
      where: {
        role: 'sales_agent',
        // Assuming users have expertise metadata
        expertise: productCategory || lead.metadata?.productInterest,
      },
    });

    if (expertUsers.length > 0) {
      // Return the user with the least current assignments
      const userWithLeastLeads = await this.findUserWithLeastLeads(expertUsers.map(u => u.id));
      return userWithLeastLeads;
    }

    return this.assignRoundRobin();
  }

  private async assignRoundRobin(): Promise<string> {
    const salesAgents = await this.userModel.findAll({
      where: { role: 'sales_agent', isActive: true },
    });

    if (salesAgents.length === 0) return null;

    return this.findUserWithLeastLeads(salesAgents.map(u => u.id));
  }

  private async findUserWithLeastLeads(userIds: string[]): Promise<string> {
    const leadCounts = await Promise.all(
      userIds.map(async (userId) => {
        const count = await this.leadModel.count({
          where: { assignedToId: userId },
        });
        return { userId, count };
      })
    );

    leadCounts.sort((a, b) => a.count - b.count);
    return leadCounts[0].userId;
  }
}

// services/ai-lead-qualification.service.ts
import { Injectable } from '@nestjs/common';
import { OpenAI } from 'langchain/llms/openai';
import { PromptTemplate } from 'langchain/prompts';
import { Lead, BANTScore } from '../models/lead.model';

@Injectable()
export class AILeadQualificationService {
  private llm: OpenAI;

  constructor() {
    this.llm = new OpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      temperature: 0.3,
    });
  }

  async qualifyLead(lead: Lead, conversationHistory?: string[]): Promise<{
    budget: BANTScore;
    authority: BANTScore;
    need: BANTScore;
    timeline: BANTScore;
    reasoning: string;
  }> {
    const prompt = PromptTemplate.fromTemplate(`
      Analyze the following lead information and conversation history to determine BANT qualification:

      Lead Information:
      - Name: {firstName} {lastName}
      - Company: {company}
      - Job Title: {jobTitle}
      - Email: {email}
      - Source: {source}
      - Notes: {notes}

      Conversation History:
      {conversationHistory}

      Based on this information, rate each BANT criterion as LOW, MEDIUM, or HIGH and provide reasoning:

      Budget: How likely is this lead to have the financial resources?
      Authority: How likely is this person to make or influence purchase decisions?
      Need: How clear is their need for our product/service?
      Timeline: How urgent is their need or purchase timeline?

      Return your response in this JSON format:
      {{
        "budget": "LOW|MEDIUM|HIGH",
        "authority": "LOW|MEDIUM|HIGH", 
        "need": "LOW|MEDIUM|HIGH",
        "timeline": "LOW|MEDIUM|HIGH",
        "reasoning": "Brief explanation of your assessment"
      }}
    `);

    const formattedPrompt = await prompt.format({
      firstName: lead.firstName,
      lastName: lead.lastName,
      company: lead.company || 'Not provided',
      jobTitle: lead.jobTitle || 'Not provided',
      email: lead.email,
      source: lead.source,
      notes: lead.notes || 'None',
      conversationHistory: conversationHistory?.join('\n') || 'No conversation history available',
    });

    const response = await this.llm.call(formattedPrompt);
    
    try {
      const result = JSON.parse(response);
      return {
        budget: result.budget as BANTScore,
        authority: result.authority as BANTScore,
        need: result.need as BANTScore,
        timeline: result.timeline as BANTScore,
        reasoning: result.reasoning,
      };
    } catch (error) {
      // Fallback to manual scoring if AI fails
      return {
        budget: BANTScore.MEDIUM,
        authority: BANTScore.MEDIUM,
        need: BANTScore.MEDIUM,
        timeline: BANTScore.MEDIUM,
        reasoning: 'AI qualification failed, manual review required',
      };
    }
  }

  async suggestNextAction(lead: Lead): Promise<string> {
    const prompt = PromptTemplate.fromTemplate(`
      Based on the following lead information, suggest the best next action:

      Lead: {firstName} {lastName}
      Status: {status}
      Score: {score}/100
      Last Contact: {lastContact}
      Assigned To: {assignedTo}
      
      BANT Scores:
      - Budget: {budget}
      - Authority: {authority}
      - Need: {need}
      - Timeline: {timeline}

      Suggest a specific, actionable next step for this lead.
    `);

    const formattedPrompt = await prompt.format({
      firstName: lead.firstName,
      lastName: lead.lastName,
      status: lead.status,
      score: lead.score,
      lastContact: lead.lastContactedAt || 'Never',
      assignedTo: lead.assignedTo?.firstName || 'Unassigned',
      budget: lead.budget || 'Not assessed',
      authority: lead.authority || 'Not assessed',
      need: lead.need || 'Not assessed',
      timeline: lead.timeline || 'Not assessed',
    });

    return await this.llm.call(formattedPrompt);
  }
}

// ===== MAIN LEADS SERVICE =====

// services/leads.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Lead, LeadStatus } from '../models/lead.model';
import { LeadActivity, ActivityType } from '../models/lead-activity.model';
import { CreateLeadDto } from '../dto/create-lead.dto';
import { UpdateLeadDto } from '../dto/update-lead.dto';
import { CreateActivityDto } from '../dto/create-activity.dto';
import { LeadScoringService } from './lead-scoring.service';
import { LeadAssignmentService, AssignmentStrategy } from './lead-assignment.service';
import { AILeadQualificationService } from './ai-lead-qualification.service';

@Injectable()
export class LeadsService {
  constructor(
    @InjectModel(Lead)
    private leadModel: typeof Lead,
    @InjectModel(LeadActivity)
    private activityModel: typeof LeadActivity,
    private leadScoringService: LeadScoringService,
    private leadAssignmentService: LeadAssignmentService,
    private aiQualificationService: AILeadQualificationService,
  ) {}

  async create(createLeadDto: CreateLeadDto): Promise<Lead> {
    const lead = await this.leadModel.create(createLeadDto);
    
    // Auto-assign if no specific assignment
    if (!createLeadDto.assignedToId) {
      await this.leadAssignmentService.assignLead(
        lead.id,
        AssignmentStrategy.EXPERTISE,
        { productCategory: createLeadDto.metadata?.productInterest }
      );
    }

    // Create initial activity
    await this.createActivity({
      leadId: lead.id,
      type: ActivityType.NOTE,
      title: 'Lead Created',
      description: `New lead created from ${createLeadDto.source}`,
    });

    return this.findOne(lead.id);
  }

  async findAll(query?: any): Promise<{ leads: Lead[]; total: number }> {
    const { page = 1, limit = 10, status, assignedToId, source } = query;
    
    const where: any = {};
    if (status) where.status = status;
    if (assignedToId) where.assignedToId = assignedToId;
    if (source) where.source = source;

    const { rows: leads, count: total } = await this.leadModel.findAndCountAll({
      where,
      include: [
        {
          model: LeadActivity,
          limit: 5,
          order: [['createdAt', 'DESC']],
        },
      ],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      order: [['createdAt', 'DESC']],
    });

    return { leads, total };
  }

  async findOne(id: string): Promise<Lead> {
    const lead = await this.leadModel.findByPk(id, {
      include: [
        {
          model: LeadActivity,
          order: [['createdAt', 'DESC']],
        },
      ],
    });

    if (!lead) {
      throw new NotFoundException(`Lead with ID ${id} not found`);
    }

    return lead;
  }

  async update(id: string, updateLeadDto: UpdateLeadDto): Promise<Lead> {
    const lead = await this.findOne(id);
    
    const oldStatus = lead.status;
    await lead.update(updateLeadDto);

    // Update score if BANT data changed
    if (updateLeadDto.budget || updateLeadDto.authority || updateLeadDto.need || updateLeadDto.timeline) {
      await this.leadScoringService.updateLeadScore(lead);
    }

    // Log status change
    if (updateLeadDto.status && updateLeadDto.status !== oldStatus) {
      await this.createActivity({
        leadId: id,
        type: ActivityType.STATUS_CHANGE,
        title: 'Status Changed',
        description: `Status changed from ${oldStatus} to ${updateLeadDto.status}`,
      });
    }

    return this.findOne(id);
  }

  async createActivity(createActivityDto: CreateActivityDto): Promise<LeadActivity> {
    const activity = await this.activityModel.create(createActivityDto);
    
    // Update last contacted timestamp
    await this.leadModel.update(
      { lastContactedAt: new Date() },
      { where: { id: createActivityDto.leadId } }
    );

    return activity;
  }

  async getActivities(leadId: string): Promise<LeadActivity[]> {
    return this.activityModel.findAll({
      where: { leadId },
      order: [['createdAt', 'DESC']],
    });
  }

  async qualifyWithAI(leadId: string, conversationHistory?: string[]): Promise<Lead> {
    const lead = await this.findOne(leadId);
    
    const qualification = await this.aiQualificationService.qualifyLead(lead, conversationHistory);
    
    await lead.update({
      budget: qualification.budget,
      authority: qualification.authority,
      need: qualification.need,
      timeline: qualification.timeline,
    });

    // Update score based on new BANT data
    await this.leadScoringService.updateLeadScore(lead);

    // Create activity for AI qualification
    await this.createActivity({
      leadId,
      type: ActivityType.NOTE,
      title: 'AI Qualification Complete',
      description: `AI qualification completed: ${qualification.reasoning}`,
      metadata: { qualification },
    });

    return this.findOne(leadId);
  }

  async getSuggestedNextAction(leadId: string): Promise<string> {
    const lead = await this.findOne(leadId);
    return this.aiQualificationService.suggestNextAction(lead);
  }

  async getUpcomingFollowUps(userId?: string): Promise<Lead[]> {
    const where: any = {
      nextFollowUp: {
        $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next 7 days
      },
    };

    if (userId) {
      where.assignedToId = userId;
    }

    return this.leadModel.findAll({
      where,
      order: [['nextFollowUp', 'ASC']],
    });
  }

  async convertLead(leadId: string): Promise<Lead> {
    const lead = await this.findOne(leadId);
    
    await lead.update({ status: LeadStatus.CLOSED_WON });

    await this.createActivity({
      leadId,
      type: ActivityType.STATUS_CHANGE,
      title: 'Lead Converted',
      description: 'Lead successfully converted to customer',
    });

    return lead;
  }
}

// ===== CONTROLLER =====

// controllers/leads.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { LeadsService } from '../services/leads.service';
import { CreateLeadDto } from '../dto/create-lead.dto';
import { UpdateLeadDto } from '../dto/update-lead.dto';
import { CreateActivityDto } from '../dto/create-activity.dto';

@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  create(@Body() createLeadDto: CreateLeadDto) {
    return this.leadsService.create(createLeadDto);
  }

  @Get()
  findAll(@Query() query: any) {
    return this.leadsService.findAll(query);
  }

  @Get('follow-ups')
  getUpcomingFollowUps(@Query('userId') userId?: string) {
    return this.leadsService.getUpcomingFollowUps(userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.leadsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateLeadDto: UpdateLeadDto) {
    return this.leadsService.update(id, updateLeadDto);
  }

  @Post(':id/activities')
  createActivity(@Body() createActivityDto: CreateActivityDto) {
    return this.leadsService.createActivity(createActivityDto);
  }

  @Get(':id/activities')
  getActivities(@Param('id') id: string) {
    return this.leadsService.getActivities(id);
  }

  @Post(':id/qualify')
  qualifyWithAI(
    @Param('id') id: string,
    @Body() body: { conversationHistory?: string[] }
  ) {
    return this.leadsService.qualifyWithAI(id, body.conversationHistory);
  }

  @Get(':id/next-action')
  getSuggestedNextAction(@Param('id') id: string) {
    return this.leadsService.getSuggestedNextAction(id);
  }

  @Post(':id/convert')
  convertLead(@Param('id') id: string) {
    return this.leadsService.convertLead(id);
  }
}

// ===== MODULE =====

// leads.module.ts
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { LeadsController } from './controllers/leads.controller';
import { LeadsService } from './services/leads.service';
import { LeadScoringService } from './services/lead-scoring.service';
import { LeadAssignmentService } from './services/lead-assignment.service';
import { AILeadQualificationService } from './services/ai-lead-qualification.service';
import { Lead } from './models/lead.model';
import { LeadActivity } from './models/lead-activity.model';
import { User } from './models/user.model';

@Module({
  imports: [
    SequelizeModule.forFeature([Lead, LeadActivity, User]),
  ],
  controllers: [LeadsController],
  providers: [
    LeadsService,
    LeadScoringService,
    LeadAssignmentService,
    AILeadQualificationService,
  ],
  exports: [LeadsService],
})
export class LeadsModule {}

// ===== CHATBOT INTEGRATION EXAMPLE =====

// services/chatbot-lead-capture.service.ts
import { Injectable } from '@nestjs/common';
import { LeadsService } from './leads.service';
import { LeadSource, Lead } from '../models/lead.model';
import { ActivityType } from '../models/lead-activity.model';

@Injectable()
export class ChatbotLeadCaptureService {
  constructor(private leadsService: LeadsService) {}

  async captureLeadFromChatbot(chatbotInteraction: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    company?: string;
    conversationHistory: string[];
    intent?: string;
  }): Promise<Lead> {
    // Check if lead already exists
    const existingLead = await this.leadsService.findByEmail(chatbotInteraction.email);
    
    if (existingLead) {
      // Add new chatbot interaction activity
      await this.leadsService.createActivity({
        leadId: existingLead.id,
        type: ActivityType.CHATBOT_INTERACTION,
        title: 'New Chatbot Conversation',
        description: 'Lead engaged with chatbot again',
        metadata: {
          conversationHistory: chatbotInteraction.conversationHistory,
          intent: chatbotInteraction.intent,
        },
      });
      
      return existingLead;
    }

    // Create new lead
    const lead = await this.leadsService.create({
      firstName: chatbotInteraction.firstName,
      lastName: chatbotInteraction.lastName,
      email: chatbotInteraction.email,
      phone: chatbotInteraction.phone,
      company: chatbotInteraction.company,
      source: LeadSource.CHATBOT,
      metadata: {
        intent: chatbotInteraction.intent,
        initialConversation: chatbotInteraction.conversationHistory,
      },
    });

    // Auto-qualify with AI using conversation history
    await this.leadsService.qualifyWithAI(lead.id, chatbotInteraction.conversationHistory);

    return lead;
  }
}