import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Op } from 'sequelize';
import {
  Lead,
  LeadStatus,
  QualificationStatus,
  LeadCategory,
  LeadSource
} from '../models/lead.model';
import { LeadActivity } from '../models/lead-activity.model';
import { Opportunity } from '../models/opportunity.model';
import { CreateLeadDto } from '../dto/create-lead.dto';
import { UpdateLeadDto } from '../dto/update-lead.dto';
import { QualifyLeadDto } from '../dto/qualify-lead.dto';
import { LeadFiltersDto } from '../dto/lead-filters.dto';
import { LeadScoringService } from './lead-scoring.service';
import { LeadAssignmentService } from './lead-assignment.service';
import { LeadActivityService } from './lead-activity.service';
import { NotificationService } from './notification.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PotentialContact } from '../models/potential-contact.model';
import { WorkflowExecutionService } from './workflow-execution.service';
import { WorkflowSyncService } from './workflow-sync.service';

@Injectable()
export class LeadService {
  constructor(
    @InjectModel(Lead)
    private readonly leadModel: typeof Lead,
    @InjectModel(Opportunity)
    private readonly opportunityModel: typeof Opportunity,

    @InjectModel(PotentialContact)
    private readonly potentialContact: typeof PotentialContact,
    private readonly scoringService: LeadScoringService,
    private readonly assignmentService: LeadAssignmentService,
    private readonly activityService: LeadActivityService,
    private readonly notificationService: NotificationService,
    private readonly eventEmitter: EventEmitter2,
    @Inject('ORDERS_SERVICE')
    private readonly ordersClient: ClientProxy,
    private readonly workflowExecutionService: WorkflowExecutionService,
    private readonly workflowSyncService: WorkflowSyncService
  ) { }

  async create(createLeadDto: any, userId: string): Promise<Lead> {
    console.log('createLeadDto', createLeadDto);

    try {
      if (!createLeadDto.projectId) {
        throw new Error('projectId required!');
      }

      let potentialContactId: string | null = null;
      let existingContactId: string | null = null;
      let newContactData: any = null;

      // CASE 1: New contact
      if (createLeadDto.isNewContact) {
        // First check if contact already exists
        let existingContact: any = null;
        try {
          const findContactResponse = await firstValueFrom(
            this.ordersClient.send('crm.orders.findContactByEmailOrPhone', {
              projectId: createLeadDto.projectId,
              email: createLeadDto.contactData.email,
              phone: createLeadDto.contactData.phone
            })
          );

          if (findContactResponse.success && findContactResponse.data) {
            existingContact = findContactResponse.data;
          }
        } catch (err) {
          console.error('Error checking for existing contact:', err);
        }


        if (existingContact) {
          existingContactId = existingContact.id;
        } else {
          // Create potential client
          const contactResponse = await firstValueFrom(
            this.ordersClient.send('crm.orders.create_contact', {
              userId, // Current user creating the contact
              contactData: {
                name: createLeadDto.contactData.name,
                email: createLeadDto.contactData.email,
                phone: createLeadDto.contactData.phone,
                physicalAddress:
                  createLeadDto.contactData.physicalAddress,
                position: createLeadDto.contactData.position,
                department: createLeadDto.contactData.department,
                source: 'agent',
                projectId: createLeadDto.projectId
              }
            })
          );

          console.log(contactResponse);

          if (contactResponse.success == false) {
            throw new BadRequestException(
              `${contactResponse.error}`
            );
          }

          if (!contactResponse.success) {
            throw new BadRequestException(
              `Failed to create client: ${contactResponse.error}`
            );
          }

          existingContactId = contactResponse.data.id;
        }

        // // Create potential contact
        // const contact = await this.potentialContact.create({
        //   ...createLeadDto.contactData,
        // });
        // potentialContactId = contact.id;
      }
      // CASE 2: Existing Client
      else {
        // CASE 2a: Existing contact
        if (createLeadDto.existingContactId) {
          existingContactId = createLeadDto.existingContactId;
        } else if (createLeadDto.contactId) {
          existingContactId = createLeadDto.contactId;
        }
        // CASE 2b: New contact for existing client
        else if (createLeadDto.newContactData) {
          newContactData = createLeadDto.newContactData;
        }
      }

      // Clean the DTO and set proper default values
      const {
        isNewContact,
        contactData,
        newContactData: _, // Renamed to avoid conflict
        existingContactId: ___, // Renamed to avoid conflict
        ...cleanDto
      } = createLeadDto;

      let newDto: any = {
        ...cleanDto,
        existingContactId,
        newContactData,
        score: 0 // Initial score, will be calculated during qualification
      };

      // Ensure assignedTo is undefined if empty
      if (!newDto.assignedTo) {
        newDto.assignedTo = undefined;
      }

      const lead = await this.leadModel.create({
        ...newDto,
        createdBy: userId,
        category: LeadCategory.WARM // Temporarily set to WARM to route to Marketing
      });

      // Get active workflows for the project to check for automation
      const workflows = await this.workflowSyncService.getActiveWorkflows(
        lead.projectId
      );


      // Check if there is a workflow with 'lead_created' trigger AND 'assign_agent' action
      const hasAssignAgentWorkflow = workflows.some((wf) => {
        const hasTrigger = wf.workflowDefinition.nodes.some(
          (n) =>
            n.type === 'triggerNode' &&
            n.data?.triggerType === 'lead_created'
        );
        if (!hasTrigger) return false;

        return wf.workflowDefinition.nodes.some(
          (n) =>
            n.type === 'actionNode' &&
            n.data?.actionType === 'assign_agent'
        );
      });

      // Auto-assign new lead to Marketing department member if not already assigned
      // AND if no automation workflow is configured to handle assignment
      if (!lead.assignedTo && !hasAssignAgentWorkflow) {
        try {
          const assignedMemberId =
            await this.assignmentService.assignLeadByCategory(
              lead,
              lead.projectId
            );

          if (assignedMemberId) {
            // Reset category to null after assignment
            await lead.update({ category: null });

            // Log assignment activity
            await this.activityService.createActivity({
              leadId: lead.id,
              type: 'ASSIGNMENT_CHANGE',
              title: 'Lead Auto-Assigned',
              description: `New lead automatically assigned to Marketing team member`,
              metadata: {
                assignedTo: assignedMemberId,
                assignmentMethod: 'round_robin',
                department: 'Marketing'
              },
              performedBy: userId
            });
          } else {
            // Reset category to null if assignment failed
            await lead.update({ category: null });
          }
        } catch (error) {
          console.error('Failed to auto-assign lead:', error);
          // Reset category to null even if assignment fails
          await lead.update({ category: null });
          // Continue even if assignment fails - lead is still created
        }
      }


      // Calculate initial score AFTER lead is created
      // await this.scoringService.calculateAndUpdateScore(lead);

      // Create initial activity
      await this.activityService.createActivity({
        leadId: lead.id,
        type: 'STATUS_CHANGE',
        title: 'Lead Created',
        description: `Lead created from ${lead.source}`,
        performedBy: userId,
        isAutomated: false
      });

      // Check for lead automation workflows (reuse previously fetched workflows)
      const hasLeadCreatedTrigger = workflows.some((wf) =>
        wf.workflowDefinition.nodes.some(
          (n) =>
            n.type === 'triggerNode' &&
            n.data?.triggerType === 'lead_created'
        )
      );

      if (hasLeadCreatedTrigger) {
        // Execute workflows
        // Don't await to avoid blocking response
        setImmediate(async () => {
          this.workflowExecutionService.executeWorkflows(
            lead.projectId,
            lead,
            'lead_created'
          );
        });
      }

      // Emit event for real-time updates
      this.eventEmitter.emit('lead.created', { lead, userId });

      console.log('Active workflows for project:', JSON.stringify(workflows));


      return lead.reload({
        include: [
          {
            model: LeadActivity,
            limit: 5,
            order: [['createdAt', 'DESC']]
          }
        ]
      });
    } catch (error) {
      console.log(error);
      console.log(error.stack);
      throw error;
    }
  }

  async assignLead(data: { body: any; userId: string }) {
    try {

      const lead: Lead | null = await this.leadModel.findByPk(
        data.body.leadId
      );

      if (!lead) {
        throw new NotFoundException('lead cannot be located');
      }

      // Use the assignment service with notification
      await this.assignmentService.assignLeadToMember(
        lead,
        data.body.memberId,
        data.userId
      );

      await this.activityService.logAssignAcitivity(
        lead.id,
        'Assign lead to agent/member',
        data.userId
      );

      return lead.reload();
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async findAll(filters: LeadFiltersDto): Promise<{
    data: any[];
    total: number;
    page: number;
    pages: number;
  }> {
    const { page, limit, sortBy, sortOrder, projectId, ...filterParams } = filters;

    const offset = (page - 1) * limit;

    const where: any = {};

    if (!projectId) {
      throw new NotFoundException('project id not included');
    }

    where.projectId = projectId;

    // Build where conditions
    if (filterParams.status) {
      where.status = filterParams.status;
    }
    if (filterParams.source) where.source = filterParams.source;
    if (filterParams.priority) where.priority = filterParams.priority;
    if (filterParams.assignedTo) where.assignedTo = filterParams.assignedTo;

    if (
      filterParams.minScore !== undefined ||
      filterParams.maxScore !== undefined
    ) {
      where.score = {};
      if (filterParams.minScore !== undefined)
        where.score.gte = filterParams.minScore;
      if (filterParams.maxScore !== undefined)
        where.score.lte = filterParams.maxScore;
    }

    if (filterParams.createdAfter || filterParams.createdBefore) {
      where.createdAt = {};
      if (filterParams.createdAfter)
        where.createdAt.gte = filterParams.createdAfter;
      if (filterParams.createdBefore)
        where.createdAt.lte = filterParams.createdBefore;
    }

    if (filterParams.tags && filterParams.tags.length > 0) {
      // In real app would use Op.contains
      where.tags = filterParams.tags;
    }

    if (filterParams.search) {
      // In real app would use Op.iLike and Op.or
      // Simplified search implementation
    }

    const { count, rows } = await this.leadModel.findAndCountAll({
      where,
      limit,
      offset,
      order: [[sortBy, sortOrder]]
    });

    // Fetch client and contact details for each lead (potential OR existing)
    const leadsWithDetails = await Promise.all(
      rows.map(async (lead) => {
        const leadData = lead.toJSON();
        try {
          let contact = null;

          // SCENARIO 1: Lead has Potential Client/Contact (new client)
          if (lead.potentialContactId) {
            const potentialContact =
              await this.potentialContact.findByPk(
                lead.potentialContactId
              );

            contact = potentialContact
              ? potentialContact.toJSON()
              : null;
          }
          // SCENARIO 2 & 3: Lead has Existing Client
          else if (lead.existingContactId) {
            // Fetch actual Client from Orders service

            // SCENARIO 2: Existing contact
            try {
              const contactResponse = await firstValueFrom(
                this.ordersClient.send(
                  'orders.contacts.findOne',
                  {
                    id: lead.existingContactId,
                    userId: lead.createdBy // Use lead creator's userId for validation
                  }
                )
              );
              contact = contactResponse || null;
            } catch (error) {
              console.error(
                `Failed to fetch existing contact ${lead.existingContactId}:`,
                error
              );
            }
            // SCENARIO 3: New contact data (stored as JSON, not yet created in Orders service)
          } else if (lead.newContactData) {
            // Return newContactData as contact until lead is converted
            contact = lead.newContactData as any;
          }

          return {
            ...leadData,
            contact
          };
        } catch (error) {
          console.error(
            `Failed to fetch client/contact for lead ${lead.id}:`,
            error
          );
          return {
            ...leadData,
            client: null,
            contact: null
          };
        }
      })
    );

    return {
      data: leadsWithDetails,
      total: count,
      page: page || 1,
      pages: Math.ceil(count / (limit || 1))
    };
  }

  async findOne(id: string): Promise<Lead> {
    const lead = await this.leadModel.findByPk(id, {
      include: [
        {
          model: LeadActivity,
          limit: 10,
          order: [['createdAt', 'DESC']]
        }
      ]
    });

    if (!lead) {
      throw new NotFoundException(`Lead with ID ${id} not found`);
    }

    // Fetch client and contact data based on lead type
    let client = null;
    let contact = null;

    try {
      // SCENARIO 1: Lead has Potential Client/Contact (new client)
      if (lead.potentialContactId) {
        const potentialContact = await this.potentialContact.findByPk(
          lead.potentialContactId
        );

        contact = potentialContact ? potentialContact.toJSON() : null;
      }
      // SCENARIO 2 & 3: Lead has Existing Client
      else if (lead.existingContactId) {
        // SCENARIO 2: Existing contact
        try {
          const contactResponse = await firstValueFrom(
            this.ordersClient.send('orders.contacts.findOne', {
              id: lead.existingContactId,
              userId: lead.createdBy
            })
          );
          contact = contactResponse || null;
        } catch (error) {
          console.error(
            `Failed to fetch existing contact ${lead.existingContactId}:`,
            error
          );
        }
        // SCENARIO 3: New contact data (stored as JSON, not yet created in Orders service)
      } else if (lead.newContactData) {
        contact = lead.newContactData as any;
      }
    } catch (error) {
      console.error(
        `Failed to fetch client/contact for lead ${lead.id}:`,
        error
      );
    }

    // Return lead with client and contact data
    const leadData = lead.toJSON() as any;
    leadData.client = client;
    leadData.contact = contact;

    return leadData as Lead;
  }

  async findByEmail(email: string): Promise<Lead | null> {
    const lead = await this.leadModel.findOne({
      where: { email },
      include: [
        {
          model: LeadActivity,
          limit: 10,
          order: [['createdAt', 'DESC']]
        }
      ]
    });

    if (!lead) return null;

    // Fetch client and contact data based on lead type
    let client = null;
    let contact = null;

    try {
      // SCENARIO 1: Potential client/contact (new client)
      if (lead.potentialContactId) {
        const potentialContact = await this.potentialContact.findByPk(
          lead.potentialContactId
        );

        contact = potentialContact ? potentialContact.toJSON() : null;
      }
      // SCENARIO 2 & 3: Existing client/contact
      else if (lead.existingContactId) {
        try {
          const contactResponse = await firstValueFrom(
            this.ordersClient.send('orders.contacts.findOne', {
              id: lead.existingContactId,
              userId: lead.createdBy
            })
          );
          contact = contactResponse || null;
        } catch (error) {
          console.error(
            `Failed to fetch existing contact ${lead.existingContactId}:`,
            error
          );
        }
      } else if (lead.newContactData) {
        contact = lead.newContactData as any;
      }
    } catch (error) {
      console.error(
        `Failed to fetch client/contact for lead ${lead.id}:`,
        error
      );
    }

    const leadData = lead.toJSON() as any;
    leadData.contact = contact;

    return leadData as Lead;
  }

  async update(
    id: string,
    updateLeadDto: any,
    userId: string
  ): Promise<Lead> {
    // Fetch the actual model instance for updating
    const leadModel = await this.leadModel.findByPk(id);

    if (!leadModel) {
      throw new NotFoundException(`Lead with ID ${id} not found`);
    }

    const previousStatus = leadModel.status;
    const previousAssignee = leadModel.assignedTo;

    try {
      let potentialContactId: string | null =
        leadModel.potentialContactId;
      let existingContactId: string | null = leadModel.existingContactId;
      let newContactData: any = leadModel.newContactData;

      // Handle client/contact updates based on the scenario
      if (updateLeadDto.isNewContact !== undefined) {
        // CASE 1: New Client (update or create PotentialClient + PotentialContact)
        // If lead already has a potential client, update it
        // Otherwise, create a new potential client
        // If lead already has a potential contact, update it
        if (leadModel.potentialContactId && updateLeadDto.contactData) {
          await this.potentialContact.update(
            updateLeadDto.contactData,
            { where: { id: leadModel.potentialContactId } }
          );
        }
        // Otherwise, create a new potential contact
        else if (updateLeadDto.contactData) {
          const contact = await this.potentialContact.create({
            ...updateLeadDto.contactData
          });
          potentialContactId = contact.id;
        }

        // Clear existing client fields
        existingContactId = null;
        newContactData = null;
      }
      // CASE 2 & 3: Existing Client
      // If isNewClient is not provided, just update the existing client/contact data
      else {
        // Update potential client/contact if they exist

        if (leadModel.potentialContactId && updateLeadDto.contactData) {
          await this.potentialContact.update(
            updateLeadDto.contactData,
            { where: { id: leadModel.potentialContactId } }
          );
        }

        if (updateLeadDto.existingContactId !== undefined) {
          existingContactId = updateLeadDto.existingContactId;
        }
        if (updateLeadDto.newContactData !== undefined) {
          newContactData = updateLeadDto.newContactData;
        }
      }

      // Clean the DTO
      const {
        contactData,
        newContactData: _, // Renamed to avoid conflict
        existingContactId: ___, // Renamed to avoid conflict
        ...cleanDto
      } = updateLeadDto;

      // Build update object
      const updateData: any = {
        ...cleanDto
      };

      // Only include client/contact fields if they were explicitly set
      if (updateLeadDto.isNewClient !== undefined) {
        // Set fields explicitly, using null to clear them in DB
        updateData.potentialContactId = potentialContactId ?? null;
        updateData.existingContactId = existingContactId ?? null;
        updateData.newContactData = newContactData ?? null;
      } else {
        // Only update fields that were provided
        if (potentialContactId !== leadModel.potentialContactId)
          updateData.potentialContactId = potentialContactId ?? null;
        if (existingContactId !== leadModel.existingContactId)
          updateData.existingContactId = existingContactId ?? null;
        if (newContactData !== leadModel.newContactData)
          updateData.newContactData = newContactData ?? null;
      }

      // Remove undefined values (but keep null values to clear fields)
      Object.keys(updateData).forEach((key) => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      await leadModel.update(updateData);

      // Track status change
      if (
        updateLeadDto.status &&
        updateLeadDto.status !== previousStatus
      ) {
        await this.activityService.createActivity({
          leadId: id,
          type: 'STATUS_CHANGE',
          title: 'Status Updated',
          description: `Status changed from ${previousStatus} to ${updateLeadDto.status}`,
          metadata: {
            previousValue: previousStatus,
            newValue: updateLeadDto.status
          },
          performedBy: userId
        });

        // Send status change notification
        await this.notificationService.notifyLeadStatusChange(
          leadModel,
          previousStatus,
          updateLeadDto.status,
          userId
        );
      }

      // Track assignment change
      if (
        updateLeadDto.assignedTo &&
        updateLeadDto.assignedTo !== previousAssignee
      ) {
        await this.activityService.createActivity({
          leadId: id,
          type: 'ASSIGNMENT_CHANGE',
          title: 'Lead Reassigned',
          description: 'Lead assigned to new user',
          metadata: {
            previousValue: previousAssignee,
            newValue: updateLeadDto.assignedTo
          },
          performedBy: userId
        });
      }

      // Log general update activity
      await this.activityService.createActivity({
        leadId: id,
        type: 'NOTE',
        title: 'Lead Updated',
        description: 'Lead information has been updated',
        performedBy: userId
      });

      // Emit update event
      this.eventEmitter.emit('lead.updated', {
        lead: leadModel,
        userId,
        changes: updateLeadDto
      });

      // Return the full lead data with client/contact details
      return this.findOne(id);
    } catch (error) {
      console.log('Error updating lead:', error);
      throw error;
    }
  }

  async findByCartId(projectId: string, cartId: string): Promise<Lead | null> {
    try {
      const lead = await this.leadModel.findOne({
        where: {
          projectId,
          source: LeadSource.CART,
          sourceMetadata: {
            cartId: cartId
          }
        }
      });

      return lead;
    } catch (error) {
      console.log(`Error finding lead by cart ID: ${error.message}`);
      return null;
    }
  }

  async remove(id: string): Promise<any> {
    try {
      const leadModel = await this.leadModel.findByPk(id);

      if (!leadModel) {
        throw new NotFoundException(`Lead with ID ${id} not found`);
      }

      await leadModel.destroy();

      return { success: true };
    } catch (error) {
      throw error;
    }
  }

  async bulkAssign(
    leadIds: string[],
    assignToId: string,
    userId: string
  ): Promise<void> {
    await this.leadModel.update(
      { assignedTo: assignToId },
      { where: { id: leadIds } }
    );

    // Create activities for each lead
    const activities = leadIds.map((leadId) => ({
      leadId,
      type: 'ASSIGNMENT_CHANGE',
      title: 'Bulk Assignment',
      description: 'Lead assigned via bulk operation',
      performedBy: userId
    }));

    await this.activityService.bulkCreateActivities(activities);

    // Emit event
    this.eventEmitter.emit('leads.bulk.assigned', {
      leadIds,
      assignToId,
      userId
    });
  }

  async getLeadStats(projectId: string): Promise<any> {
    const where: any = projectId ? { projectId: projectId } : {};

    const [totalLeads, newLeads, qualifiedLeads, convertedLeads] =
      await Promise.all([
        this.leadModel.count({ where }),
        this.leadModel.count({
          where: { ...where, status: LeadStatus.NEW }
        }),
        this.leadModel.count({
          where: { ...where, status: LeadStatus.QUALIFIED }
        }),
        this.leadModel.count({
          where: { ...where, status: LeadStatus.CONVERTED }
        })
      ]);

    // Simplified aggregations (in real app would use sequelize aggregations)
    const avgScore = 75; // Mock value
    const leadsBySource = [
      { source: 'WEBSITE', count: 10 },
      { source: 'CHATBOT', count: 5 }
    ];
    const leadsByStatus = [
      { status: 'NEW', count: newLeads },
      { status: 'QUALIFIED', count: qualifiedLeads },
      { status: 'CONVERTED', count: convertedLeads }
    ];

    return {
      totalLeads,
      newLeads,
      qualifiedLeads,
      convertedLeads,
      avgScore,
      leadsBySource,
      leadsByStatus,
      conversionRate:
        totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0
    };
  }

  async qualifyLead(
    leadId: string,
    qualificationData: QualifyLeadDto,
    userId: string
  ): Promise<Lead> {
    // Fetch the actual model instance for updating
    const leadModel = await this.leadModel.findByPk(leadId);

    if (!leadModel) {
      throw new NotFoundException(`Lead with ID ${leadId} not found`);
    }

    console.log('log qualifying lead', leadModel);

    const previousStatus = leadModel.status;

    // Calculate score based on BANT enum values
    const score = this.calculateBANTScore(qualificationData);

    // Determine lead category based on score
    const category = this.categorizeLead(score);

    // Update BANT fields, qualification status, and category
    await leadModel.update({
      budget: qualificationData.budget,
      authority: qualificationData.authority,
      need: qualificationData.need,
      timeline: qualificationData.timeline,
      score,
      category,
      qualificationStatus: QualificationStatus.COMPLETED,
      qualifiedAt: new Date(),
      qualifiedBy: userId,
      status: LeadStatus.QUALIFIED
    });

    // Auto-assign lead based on category using round robin
    // HOT leads -> Sales department, WARM/COLD leads -> Marketing department
    try {
      const assignedMemberId =
        await this.assignmentService.assignLeadByCategory(
          leadModel,
          leadModel.projectId
        );

      if (assignedMemberId) {
        // Log assignment activity
        await this.activityService.createActivity({
          leadId,
          type: 'ASSIGNMENT_CHANGE',
          title: 'Lead Auto-Assigned',
          description: `Lead automatically assigned to ${category === LeadCategory.HOT ? 'Sales' : 'Marketing'} team member`,
          metadata: {
            assignedTo: assignedMemberId,
            category,
            assignmentMethod: 'round_robin'
          },
          performedBy: userId
        });
      }
    } catch (error) {
      console.error('Failed to auto-assign lead:', error);
      // Continue even if assignment fails - lead is still qualified
    }

    // Log qualification activity
    await this.activityService.createActivity({
      leadId,
      type: 'STATUS_CHANGE',
      title: 'Lead Qualified and Categorized',
      description: `Lead has been qualified with BANT assessment and categorized as ${category}`,
      metadata: {
        budget: qualificationData.budget,
        authority: qualificationData.authority,
        need: qualificationData.need,
        timeline: qualificationData.timeline,
        score,
        category,
        action: 'qualified'
      },
      performedBy: userId
    });

    // Notify status change - use the model instance
    await this.notificationService.notifyLeadStatusChange(
      leadModel,
      previousStatus,
      LeadStatus.QUALIFIED,
      userId
    );
    console.log('category', category);

    // If lead is HOT, automatically create an Opportunity
    if (category === LeadCategory.HOT) {
      try {
        // Fetch full lead data with client/contact details
        const fullLead = await this.findOne(leadId);
        console.log(fullLead);

        await this.opportunityModel.create({
          projectId: leadModel.projectId,
          leadId: fullLead.id,
          orderId: null, // Will be set when lead is converted to WON
          orderNumber: null,
          contactId: null, // Will be set when converted to WON
          products: fullLead.products || [],
          conversionValue: null, // Will be set when converted
          conversionDate: null, // Will be set when converted
          leadScore: score,
          leadCategory: category,
          leadSource: leadModel.source,
          assignedTo: leadModel.assignedTo,
          convertedBy: null, // Will be set when converted
          notes: `Opportunity created automatically from HOT lead qualification`,
          status: 'OPEN' // Initial status
        });

        // Log opportunity creation activity
        await this.activityService.createActivity({
          leadId,
          type: 'STATUS_CHANGE',
          title: 'Opportunity Created',
          description: `HOT lead automatically moved to Opportunities`,
          metadata: {
            category,
            score,
            action: 'opportunity_created'
          },
          performedBy: userId
        });
      } catch (error) {
        console.error(
          'Failed to create opportunity for HOT lead:',
          error
        );
        // Don't throw - lead is still qualified even if opportunity creation fails
      }
    }

    // Return the full lead data with client/contact details
    return this.findOne(leadId);
  }

  private calculateBANTScore(qualificationData: QualifyLeadDto): number {
    const scores = {
      budget: 0,
      authority: 0,
      need: 0,
      timeline: 0
    };

    // Budget scoring
    switch (qualificationData.budget) {
      case 'Allocated':
        scores.budget = 100;
        break;
      case 'Under Consideration':
        scores.budget = 60;
        break;
      case 'Not Allocated':
        scores.budget = 20;
        break;
    }

    // Authority scoring
    switch (qualificationData.authority) {
      case 'Decision Maker':
        scores.authority = 100;
        break;
      case 'Approver':
        scores.authority = 80;
        break;
      case 'Influencer':
        scores.authority = 60;
        break;
      case 'End User':
        scores.authority = 40;
        break;
      case 'Unknown':
        scores.authority = 20;
        break;
    }

    // Need scoring
    switch (qualificationData.need) {
      case 'Critical':
        scores.need = 100;
        break;
      case 'High':
        scores.need = 80;
        break;
      case 'Medium':
        scores.need = 60;
        break;
      case 'Low':
        scores.need = 40;
        break;
      case 'Unknown':
        scores.need = 20;
        break;
    }

    // Timeline scoring
    switch (qualificationData.timeline) {
      case 'Immediate(<Month)':
        scores.timeline = 100;
        break;
      case '1-3Months':
        scores.timeline = 80;
        break;
      case '3-6Months':
        scores.timeline = 60;
        break;
      case '6-12Months':
        scores.timeline = 40;
        break;
      case 'Unknown':
        scores.timeline = 20;
        break;
    }

    // Calculate weighted overall score
    const weights = {
      budget: 0.3,
      authority: 0.25,
      need: 0.25,
      timeline: 0.2
    };

    const overallScore =
      scores.budget * weights.budget +
      scores.authority * weights.authority +
      scores.need * weights.need +
      scores.timeline * weights.timeline;

    return Math.round(overallScore);
  }

  private categorizeLead(score: number): LeadCategory {
    // Categorize based on score:
    // 70-100: HOT lead
    // 40-69: WARM lead
    // <40: COLD lead
    if (score >= 70) {
      return LeadCategory.HOT;
    } else if (score >= 40) {
      return LeadCategory.WARM;
    } else {
      return LeadCategory.COLD;
    }
  }

  /**
   * Convert a qualified HOT lead to either WON (with order creation) or LOST
   */
  async convertLead(
    leadId: string,
    conversionData: {
      outcome: 'WON' | 'LOST';
      notes?: string;
      clientType?: 'existing' | 'new';
      clientId?: string;
      newClient?: {
        clientType: string;
        businessName: string;
        taxId?: string;
        industry?: string;
        website?: string;
        creditLimit?: number;
        paymentTerms?: string;
        status?: string;
      };
      items?: Array<{
        productId: string;
        variantId: string;
        inventoryStockId: string;
        quantity: number;
        startDate?: any;
        endDate?: any;
        productSlotId?: string;
      }>;
      subtotal?: number;
      vatAmount?: number;
      discountAmount?: number;
      totalAmount?: number;
      shippingAmount?: number;
    },
    userId: string
  ): Promise<any> {
    console.log(conversionData);
    // Fetch full lead data with client/contact for validation
    const lead = await this.findOne(leadId);

    // Fetch the actual model instance for updating
    const leadModel = await this.leadModel.findByPk(leadId);

    if (!leadModel) {
      throw new NotFoundException(`Lead with ID ${leadId} not found`);
    }

    // Validate lead can be converted
    if (
      lead.status === LeadStatus.CONVERTED ||
      lead.status === LeadStatus.LOST
    ) {
      throw new BadRequestException(
        `Lead has already been ${lead.status.toLowerCase()}`
      );
    }

    if (lead.qualificationStatus !== QualificationStatus.COMPLETED) {
      throw new BadRequestException(
        'Only qualified leads can be converted'
      );
    }

    // Handle LOST outcome
    if (conversionData.outcome === 'LOST') {
      await leadModel.update({
        status: LeadStatus.LOST,
        notes: conversionData.notes
          ? `${lead.notes || ''}\n\nLoss Reason: ${conversionData.notes}`
          : lead.notes
      });

      // Update opportunity status to LOST if it exists
      const existingOpportunity = await this.opportunityModel.findOne({
        where: { leadId: leadId }
      });

      if (existingOpportunity) {
        await existingOpportunity.update({
          status: 'LOST',
          notes: conversionData.notes
            ? `${existingOpportunity.notes}\n\nLoss Reason: ${conversionData.notes}`
            : existingOpportunity.notes
        });
      }

      // Log loss activity
      await this.activityService.createActivity({
        leadId,
        type: 'STATUS_CHANGE',
        title: 'Lead Marked as Lost',
        description: conversionData.notes || 'Lead was not converted',
        metadata: {
          previousStatus: lead.status,
          newStatus: LeadStatus.LOST,
          reason: conversionData.notes
        },
        performedBy: userId
      });

      return { success: true, lead: await this.findOne(leadId) };
    }

    // Handle WON outcome - only for HOT leads
    if (lead.category !== LeadCategory.HOT) {
      throw new BadRequestException(
        'Only HOT leads can be converted to WON'
      );
    }

    if (!lead.products || lead.products.length === 0) {
      throw new BadRequestException(
        'Lead must have at least one product'
      );
    }

    try {
      let finalClientId: string;
      const finalContactId: string = lead.existingContactId; // Contact already exists from lead creation

      // Validate contact exists
      if (!finalContactId) {
        throw new BadRequestException(
          'Lead must have a contact. Contact should have been created during lead creation.'
        );
      }

      // Step 1: Handle Client - Either select existing or create new
      if (conversionData.clientType === 'existing') {
        // Use existing client
        if (!conversionData.clientId) {
          throw new BadRequestException(
            'Client ID is required when using existing client'
          );
        }
        finalClientId = conversionData.clientId;
      } else if (conversionData.clientType === 'new') {
        // Create new client
        if (!conversionData.newClient) {
          throw new BadRequestException(
            'Client data is required when creating new client'
          );
        }

        const clientResponse = await firstValueFrom(
          this.ordersClient.send('crm.orders.create_client', {
            userId: userId,
            projectId: lead.projectId,
            clientData: {
              businessName: conversionData.newClient.businessName,
              taxId: conversionData.newClient.taxId,
              industry: conversionData.newClient.industry,
              website: conversionData.newClient.website,
              clientType: conversionData.newClient.clientType,
              creditLimit:
                conversionData.newClient.creditLimit || 0,
              paymentTerms:
                conversionData.newClient.paymentTerms ||
                'Net 30',
              status: conversionData.newClient.status || 'Active',
              projectId: lead.projectId
            }
          })
        );

        if (!clientResponse.success) {
          throw new BadRequestException(
            `Failed to create client: ${clientResponse.error}`
          );
        }

        finalClientId = clientResponse.data.id;
      } else {
        throw new BadRequestException(
          'Client type must be either "existing" or "new"'
        );
      }

      console.log('clientId', finalClientId);
      console.log('clientId', finalContactId);

      // Step 2: Update the existing contact with the clientId
      const updateContactResponse = await firstValueFrom(
        this.ordersClient.send('orders.contacts.update', {
          contactId: finalContactId,
          updateContactDto: {
            clientId: finalClientId
          },
          userId: userId
        })
      );

      console.log(updateContactResponse);

      if (!updateContactResponse) {
        throw new BadRequestException(
          `Failed to update contact with client: ${updateContactResponse.error}`
        );
      }

      // Step 3: Build order items from conversion data
      let orderItems: any[] = [];

      if (conversionData.items && conversionData.items.length > 0) {
        // Use items provided from frontend with inventory stock selections
        orderItems = conversionData.items.map((item: any) => ({
          productId: item.productId,
          variantId: item.variantId,
          inventoryStockId: item.inventoryStockId,
          quantity: item.quantity,
          startDate: item.startDate,
          endDate: item.endDate,
          productSlotId: item.productSlotId
        }));
      }

      if (orderItems.length === 0) {
        throw new BadRequestException(
          'No valid products/variants found for order creation'
        );
      }

      // Step 4: Create Order in Orders service
      const createOrderDto: any = {
        clientId: finalClientId,
        contactId: finalContactId,
        items: orderItems,
        notes: `Order created from lead conversion - Lead ID: ${lead.id}`,
        generateInvoice: true,
        source: 'Lead'
      };

      // Include totals if provided
      if (conversionData.subtotal !== undefined) {
        createOrderDto.subtotal = conversionData.subtotal;
      }
      if (conversionData.vatAmount !== undefined) {
        createOrderDto.vatAmount = conversionData.vatAmount;
      }
      if (conversionData.discountAmount !== undefined) {
        createOrderDto.discountAmount = conversionData.discountAmount;
      }
      if (conversionData.totalAmount !== undefined) {
        createOrderDto.totalAmount = conversionData.totalAmount;
      }
      if (conversionData.shippingAmount !== undefined) {
        createOrderDto.shippingAmount = conversionData.shippingAmount;
      }

      const orderResponse = await firstValueFrom(
        this.ordersClient.send('crm.orders.create', {
          projectId: lead.projectId,
          createOrderDto,
          userId: userId
        })
      );

      if (!orderResponse.success) {
        throw new BadRequestException(
          `Failed to create order: ${orderResponse.error}`
        );
      }

      const order = orderResponse.data.order;

      // Step 5: Update lead status to CONVERTED
      await leadModel.update({
        status: LeadStatus.CONVERTED,
        notes: conversionData.notes
          ? `${lead.notes || ''}\n\nConversion Notes: ${conversionData.notes}`
          : lead.notes
      });

      // Log conversion activity
      await this.activityService.createActivity({
        leadId,
        type: 'STATUS_CHANGE',
        title: 'Lead Converted to Customer',
        description: `Lead successfully converted. Order ${order.orderNumber} created with ${orderItems.length} items.`,
        metadata: {
          previousStatus: lead.status,
          newStatus: LeadStatus.CONVERTED,
          clientId: finalClientId,
          contactId: finalContactId,
          orderId: order.id,
          orderNumber: order.orderNumber,
          orderTotal: order.totalAmount,
          itemCount: orderItems.length
        },
        performedBy: userId
      });

      // Update or create Opportunity record
      const existingOpportunity = await this.opportunityModel.findOne({
        where: { leadId: leadId }
      });

      if (existingOpportunity) {
        // Update existing opportunity
        await existingOpportunity.update({
          status: 'WON',
          orderId: order.id,
          orderNumber: order.orderNumber,
          clientId: finalClientId,
          contactId: finalContactId,
          conversionValue:
            order.totalAmount || conversionData.totalAmount,
          conversionDate: new Date(),
          convertedBy: userId,
          notes: conversionData.notes
            ? `${existingOpportunity.notes}\n\nConversion Notes: ${conversionData.notes}`
            : existingOpportunity.notes
        });
      } else {
        // Create new opportunity (fallback for leads that weren't HOT during qualification)
        await this.opportunityModel.create({
          projectId: lead.projectId,
          leadId: leadId,
          status: 'WON',
          orderId: order.id,
          orderNumber: order.orderNumber,
          clientId: finalClientId,
          contactId: finalContactId,
          products: lead.products || [],
          conversionValue:
            order.totalAmount || conversionData.totalAmount,
          conversionDate: new Date(),
          leadScore: lead.score,
          leadCategory: lead.category,
          leadSource: lead.source,
          assignedTo: lead.assignedTo,
          convertedBy: userId,
          notes: conversionData.notes
        });
      }

      return {
        success: true,
        lead: await this.findOne(leadId),
        clientId: finalClientId,
        contactId: finalContactId,
        order: orderResponse.data
      };
    } catch (error) {
      console.error('Error converting lead:', error);
      throw new BadRequestException(
        `Lead conversion failed: ${error.message}`
      );
    }
  }

  async handleAgentLeadUpdate(data: {
    sessionId: string;
    projectId: string;
    variableName: string;
    value: any;
    userId: string;
    agentId: string;
  }) {
    const { sessionId, projectId, variableName, value, userId } = data;

    // 1. Try to find existing lead by session ID
    // We need to use Op.contains or similar for JSONB search, or just rely on the fact that we can search JSON fields
    // Sequelize allows querying JSON paths
    let lead = await this.leadModel.findOne({
      where: {
        projectId,
        'sourceMetadata.chatbotConversationId': sessionId
      } as any
    });

    // 2. If not found by session, try by email or phone if applicable
    if (!lead) {
      if (variableName === 'email') {
        lead = await this.leadModel.findOne({
          where: {
            projectId,
            'newContactData.email': value
          } as any
        });
      } else if (variableName === 'phone_number') {
        lead = await this.leadModel.findOne({
          where: {
            projectId,
            'newContactData.phone': value
          } as any
        });
      }
    }

    // 3. Create or Update logic
    if (!lead) {
      // Create new lead
      const newContactData: any = {
        name: '',
        email: '',
        phone: ''
      };

      if (variableName === 'full_name') newContactData.name = value;
      if (variableName === 'email') newContactData.email = value;
      if (variableName === 'phone_number') newContactData.phone = value;

      // Let's create lead
      lead = await this.leadModel.create({
        projectId,
        createdBy: userId,
        source: LeadSource.CHATBOT,
        status: LeadStatus.NEW,
        sourceMetadata: {
          chatbotConversationId: sessionId,
          // agentId: data.agentId // Optional
        },
        newContactData,
        notes: variableName === 'company_name' ? `Company: ${value}` : undefined
      });

      // Activity log
      await this.activityService.createActivity({
        leadId: lead.id,
        type: 'STATUS_CHANGE',
        title: 'Lead Created from Agent',
        description: `Lead created by agent execution. Captured ${variableName}.`,
        performedBy: userId,
        isAutomated: true
      });

    } else {
      // Update existing lead
      const updates: any = {};
      const newContactData = { ...(lead.newContactData || {}) };

      let hasUpdates = false;

      if (variableName === 'full_name') {
        newContactData.name = value;
        hasUpdates = true;
      }
      if (variableName === 'email') {
        newContactData.email = value;
        hasUpdates = true;
      }
      if (variableName === 'phone_number') {
        newContactData.phone = value;
        hasUpdates = true;
      }

      if (variableName === 'company_name') {
        // Append to notes if not present
        const companyNote = `Company: ${value}`;
        if (!lead.notes?.includes(companyNote)) {
          updates.notes = lead.notes ? `${lead.notes}\n${companyNote}` : companyNote;
          hasUpdates = true;
        }
      }

      if (hasUpdates) {
        updates.newContactData = newContactData;
        await lead.update(updates);

        // Activity log
        await this.activityService.createActivity({
          leadId: lead.id,
          type: 'NOTE',
          title: 'Lead Information Updated by Agent',
          description: `Updated ${variableName} to ${value}.`,
          performedBy: userId,
          isAutomated: true
        });

        // Update external contact if linked
        if (lead.existingContactId) {
          const contactUpdatePayload: any = {};
          if (variableName === 'full_name') contactUpdatePayload.name = value;
          if (variableName === 'email') contactUpdatePayload.email = value;
          if (variableName === 'phone_number') contactUpdatePayload.phone = value;

          if (Object.keys(contactUpdatePayload).length > 0) {
            this.ordersClient.emit('orders.contacts.update', {
              contactId: lead.existingContactId,
              updateContactDto: contactUpdatePayload,
              userId
            });
          }
        }
      }
    }

    return lead;
  }

  async createOrUpdateFromAgent(data: any, userId: string): Promise<Lead> {
    const { email, phone_number, project_id, name, source, agentSessionId, products } = data;

    // 1. Try to find existing lead by session ID if provided
    let lead: Lead | null = null;

    if (agentSessionId) {
      lead = await this.leadModel.findOne({
        where: {
          projectId: project_id,
          'sourceMetadata.chatbotConversationId': agentSessionId
        } as any
      });
    }

    // 2. If not found by session, try by email or phone
    if (!lead) {
      lead = await this.leadModel.findOne({
        where: {
          projectId: project_id,
          [Op.or]: [
            ...(email ? [{ 'newContactData.email': email }] : []),
            ...(phone_number ? [{ 'newContactData.phone': phone_number }] : [])
          ]
        } as any
      });
    }

    // 3. If lead still not found, check if contact exists in Orders service
    let existingContactId: string | null = null;
    if (!lead && (email || phone_number)) {
      try {
        const contactResponse = await firstValueFrom(
          this.ordersClient.send('crm.orders.findContactByEmailOrPhone', {
            projectId: project_id,
            email: email,
            phone: phone_number
          })
        );

        if (contactResponse.success && contactResponse.data) {
          existingContactId = contactResponse.data.id;

          // Check if there is already a lead for this existing contact
          lead = await this.leadModel.findOne({
            where: {
              projectId: project_id,
              existingContactId: existingContactId
            } as any
          });
        }
      } catch (error) {
        console.error('Error checking for existing contact:', error);
      }
    }

    if (lead) {
      // Update existing lead
      const newContactData = { ...lead.newContactData };
      if (name) newContactData.name = name;
      if (email) newContactData.email = email;
      if (phone_number) newContactData.phone = phone_number;

      // Ensure newContactData has required fields if missing
      if (!newContactData.name) newContactData.name = '';
      if (!newContactData.email) newContactData.email = '';
      if (!newContactData.phone) newContactData.phone = '';

      const updates: any = { newContactData };

      // Link session ID if not linked
      if (agentSessionId) {
        const sourceMetadata = { ...(lead.sourceMetadata || {}) };
        if (!sourceMetadata.chatbotConversationId) {
          sourceMetadata.chatbotConversationId = agentSessionId;
          updates.sourceMetadata = sourceMetadata;
        }
      }

      // Link existing contact if found and not linked
      if (existingContactId && !lead.existingContactId) {
        updates.existingContactId = existingContactId;
      }

      await lead.update(updates);

      // Activity log
      await this.activityService.createActivity({
        leadId: lead.id,
        type: 'NOTE',
        title: 'Lead Updated from Agent',
        description: 'Lead information updated during agent conversation.',
        performedBy: userId,
        isAutomated: true
      });

      // Sync external contact if needed
      if (lead.existingContactId) {
        const contactUpdatePayload: any = {};
        if (name) contactUpdatePayload.name = name;
        if (email) contactUpdatePayload.email = email;
        if (phone_number) contactUpdatePayload.phone = phone_number;

        if (Object.keys(contactUpdatePayload).length > 0) {
          this.ordersClient.emit('orders.contacts.update', {
            contactId: lead.existingContactId,
            updateContactDto: contactUpdatePayload,
            userId
          });
        }
      }

      return lead;
    } else {
      // Create new lead
      const createLeadDto: any = {
        projectId: project_id,
        isNewContact: false,
        newContactData: {
          name: name || '',
          email: email || '',
          phone: phone_number || ''
        },
        source: LeadSource.CHATBOT,
        status: LeadStatus.NEW,
        sourceMetadata: {
          chatbotConversationId: agentSessionId
        },
        products: products || []
      };

      if (existingContactId) {
        createLeadDto.existingContactId = existingContactId;
      }

      return this.create(createLeadDto, userId);
    }
  }

  // async getQualificationTasks(assignedTo?: string, status?: string): Promise<Lead[]> {
  //   const where: any = {
  //     qualificationStatus: status || QualificationStatus.PENDING,
  //   };

  //   if (assignedTo) {
  //     where.assignedTo = assignedTo;
  //   }

  //   return this.leadModel.findAll({
  //     where,
  //     include: [
  //       {
  //         model: LeadActivity,
  //         limit: 3,
  //         order: [['createdAt', 'DESC']],
  //       },
  //     ],
  //     order: [['createdAt', 'ASC']],
  //   });
  // }
}