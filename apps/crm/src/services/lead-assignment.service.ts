import { Injectable, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { Lead, LeadCategory } from '../models/lead.model';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { NotificationService } from './notification.service';
import { firstValueFrom } from 'rxjs';
import { Op } from 'sequelize';

export enum AssignmentStrategy {
    ROUND_ROBIN = 'ROUND_ROBIN',
    LOAD_BALANCED = 'LOAD_BALANCED',
    EXPERTISE_BASED = 'EXPERTISE_BASED',
    TERRITORY_BASED = 'TERRITORY_BASED'
}

interface User {
    id: string;
    role: string;
    isActive: boolean;
    metadata?: {
        expertise?: string[];
        territories?: string[];
    };
}

interface Member {
    id: string;
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    isActive: boolean;
    department: string;
    phoneNumber: string;
    region?: string;
}

@Injectable()
export class LeadAssignmentService {
    // Track last assigned member per department for round robin
    private lastAssignedByDepartment: Map<string, string> = new Map();
    // Legacy field for backward compatibility with old round robin
    private lastAssignedUserId: string | null = null;

    constructor(
        @InjectModel(Lead)
        private readonly leadModel: typeof Lead,
        private readonly eventEmitter: EventEmitter2,
        private readonly notificationService: NotificationService,
        @Inject('AUTH_SERVICE') private readonly authService: ClientProxy
    ) {}

    /**
     * Assign lead based on its category
     * HOT leads -> Sales department
     * WARM/COLD leads -> Marketing department
     */
    async assignLeadByCategory(
        lead: Lead,
        projectId: string
    ): Promise<string | null> {
        if (!lead.category) {
            return null;
        }

        // Determine target department based on lead category
        const department =
            lead.category === LeadCategory.HOT ? 'Sales' : 'Marketing';

        // Get available members from the target department
        const members = await this.getMembersByDepartment(
            projectId,
            department
        );

        if (members.length === 0) {
            console.warn(
                `No active members found in ${department} department for project ${projectId}`
            );
            return null;
        }

        // Use round robin to assign to a member
        const assignedMemberId = await this.roundRobinAssignmentByDepartment(
            department,
            members
        );

        if (assignedMemberId) {
            await lead.update({ assignedTo: assignedMemberId });

            // Send assignment notification email
            await this.notificationService.notifyLeadAssignment(
                lead,
                assignedMemberId
            );

            this.eventEmitter.emit('lead.assigned', {
                lead,
                assignedTo: assignedMemberId,
                department,
                category: lead.category
            });
        }

        return assignedMemberId;
    }

    /**
     * Get active members from auth service filtered by department and project
     */
    private async getMembersByDepartment(
        projectId: string,
        department: string
    ): Promise<Member[]> {
        try {
            // Call auth service to get members by project
            const response = await firstValueFrom(
                this.authService.send('members.findAll.ByProjectId', {
                    projectId
                })
            );

            console.log('response', response);

            // Filter by department and active status
            const members = response.filter(
                (member: any) =>
                    member.isActive &&
                    member.department &&
                    member.department
                        .toLowerCase()
                        .includes(department.toLowerCase())
            );

            return members;
        } catch (error) {
            console.error(
                `Error fetching members from auth service: ${error.message}`
            );
            return [];
        }
    }

    /**
     * Execute round robin assignment for a specific department
     * Returns the selected member ID
     */
    async getRoundRobinMember(
        projectId: string,
        department: string = 'Sales'
    ): Promise<string | null> {
        const members = await this.getMembersByDepartment(projectId, department);
        if (members.length === 0) return null;
        return this.roundRobinAssignmentByDepartment(department, members);
    }

    /**
     * Round robin assignment per department
     * Assigns to member with the least number of active leads
     */
    private async roundRobinAssignmentByDepartment(
        department: string,
        members: Member[]
    ): Promise<string | null> {
        if (members.length === 0) {
            return null;
        }

        // Count active leads for each member
        const memberLoads = await Promise.all(
            members.map(async (member) => {
                const activeLeadCount = await this.leadModel.count({
                    where: {
                        assignedTo: member.id,
                        status: {
                            [Op.notIn]: ['CONVERTED', 'LOST']
                        }
                    }
                });
                return { member, load: activeLeadCount };
            })
        );

        // Sort by load ascending (member with least leads first)
        memberLoads.sort((a, b) => a.load - b.load);

        // If multiple members have same load, use the one that was assigned longest ago
        const minLoad = memberLoads[0].load;
        const membersWithMinLoad = memberLoads.filter(
            (m) => m.load === minLoad
        );

        let selectedMember: Member;

        if (membersWithMinLoad.length === 1) {
            // Only one member with minimum load
            selectedMember = membersWithMinLoad[0].member;
        } else {
            // Multiple members with same load - use last assigned tracking for tie-breaking
            const lastAssignedId =
                this.lastAssignedByDepartment.get(department);

            if (!lastAssignedId) {
                // First assignment - pick first member
                selectedMember = membersWithMinLoad[0].member;
            } else {
                // Find the last assigned member in the list
                const lastIndex = membersWithMinLoad.findIndex(
                    (m) => m.member.id === lastAssignedId
                );

                if (lastIndex === -1) {
                    // Last assigned member not in the list, start from beginning
                    selectedMember = membersWithMinLoad[0].member;
                } else {
                    // Move to next member in round robin among those with min load
                    const nextIndex =
                        (lastIndex + 1) % membersWithMinLoad.length;
                    selectedMember = membersWithMinLoad[nextIndex].member;
                }
            }
        }

        // Update the last assigned member for this department
        this.lastAssignedByDepartment.set(department, selectedMember.id);

        return selectedMember.id;
    }

    async assignLeadToMember(
        lead: Lead,
        memberId: string,
        assignedBy?: string
    ): Promise<void> {
        const previousAssignee = lead.assignedTo;

        await lead.update({ assignedTo: memberId });

        // Send assignment notification
        if (previousAssignee && previousAssignee !== memberId) {
            // This is a reassignment
            await this.notificationService.notifyLeadReassignment(
                lead,
                previousAssignee,
                memberId,
                assignedBy
            );
        } else {
            // This is a new assignment
            await this.notificationService.notifyLeadAssignment(
                lead,
                memberId,
                assignedBy
            );
        }

        this.eventEmitter.emit('lead.assigned', {
            lead,
            assignedTo: memberId,
            previousAssignee,
            assignedBy
        });
    }
}

// async autoAssignLead(
//   lead: Lead,
//   strategy: AssignmentStrategy = AssignmentStrategy.ROUND_ROBIN,
// ): Promise<string | null> {
//   // For microservice architecture, we would typically call user service here
//   // For now, we'll simulate available agents
//   const availableAgents = await this.getAvailableAgents();

//   if (availableAgents.length === 0) {
//     return null;
//   }

//   let assignedUserId: string;

//   switch (strategy) {
//     case AssignmentStrategy.ROUND_ROBIN:
//       assignedUserId = await this.roundRobinAssignment(availableAgents);
//       break;
//     case AssignmentStrategy.LOAD_BALANCED:
//       assignedUserId = await this.loadBalancedAssignment(availableAgents);
//       break;
//     case AssignmentStrategy.EXPERTISE_BASED:
//       assignedUserId = await this.expertiseBasedAssignment(lead, availableAgents);
//       break;
//     default:
//       assignedUserId = await this.roundRobinAssignment(availableAgents);
//   }

//   if (assignedUserId) {
//     await lead.update({ assignedTo: assignedUserId });

//     // Send assignment notification email
//     await this.notificationService.notifyLeadAssignment(lead, assignedUserId);

//     this.eventEmitter.emit('lead.assigned', {
//       lead,
//       assignedTo: assignedUserId,
//       strategy,
//     });
//   }

//   return assignedUserId;
// }
// private async loadBalancedAssignment(agents: User[]): Promise<string> {
//   const agentLoads = await Promise.all(
//     agents.map(async (agent) => {
//       const activeLeadCount = await this.leadModel.count({
//         where: {
//           assignedTo: agent.id,
//           status: {
//             // Simplified - in real app would use Op.notIn
//             // [Op.notIn]: ['CONVERTED', 'LOST'],
//           },
//         },
//       });
//       return { agent, load: activeLeadCount };
//     }),
//   );

//   // Sort by load and assign to agent with lowest load
//   agentLoads.sort((a, b) => a.load - b.load);
//   return agentLoads[0].agent.id;
// }
// private async roundRobinAssignment(agents: User[]): Promise<string> {
//   if (!this.lastAssignedUserId) {
//     this.lastAssignedUserId = agents[0].id;
//     return agents[0].id;
//   }

//   const lastIndex = agents.findIndex(agent => agent.id === this.lastAssignedUserId);
//   const nextIndex = (lastIndex + 1) % agents.length;
//   this.lastAssignedUserId = agents[nextIndex].id;

//   return agents[nextIndex].id;
// }
// private async expertiseBasedAssignment(
//   lead: Lead,
//   agents: User[],
// ): Promise<string> {
//   // Match lead products with agent expertise
//   if (lead.products && lead.products.length > 0) {
//     for (const agent of agents) {
//       const agentExpertise = agent.metadata?.expertise || [];
//       const matchingProducts = lead.products.filter(product =>
//         agentExpertise.includes(product),
//       );

//       if (matchingProducts.length > 0) {
//         return agent.id;
//       }
//     }
//   }

//   // Fallback to round-robin if no expertise match
//   return this.roundRobinAssignment(agents);
// }
// async reassignLeads(
//   fromUserId: string,
//   toUserId: string,
//   leadIds?: string[],
//   reassignedBy?: string,
// ): Promise<number> {
//   const where: any = { assignedTo: fromUserId };
//   if (leadIds) {
//     where.id = leadIds;
//   }

//   // Get the leads being reassigned for notification
//   const leadsToReassign = await this.leadModel.findAll({ where });

//   const [affectedRows] = await this.leadModel.update(
//     { assignedTo: toUserId },
//     { where },
//   );

//   // Send notification emails for each reassigned lead
//   for (const lead of leadsToReassign) {
//     await this.notificationService.notifyLeadReassignment(
//       lead,
//       fromUserId,
//       toUserId,
//       reassignedBy
//     );
//   }

//   this.eventEmitter.emit('leads.reassigned', {
//     from: fromUserId,
//     to: toUserId,
//     count: affectedRows,
//     leadIds,
//   });

//   return affectedRows;
// }

// private async getAvailableAgents(): Promise<User[]> {
//   // In a real microservice architecture, this would call the User service via TCP
//   // For now, return mock data
//   return [
//     {
//       id: 'user-1',
//       role: 'SALES_AGENT',
//       isActive: true,
//       metadata: {
//         expertise: ['Technology', 'SaaS'],
//         territories: ['North America'],
//       },
//     },
//     {
//       id: 'user-2',
//       role: 'SALES_AGENT',
//       isActive: true,
//       metadata: {
//         expertise: ['Finance', 'Healthcare'],
//         territories: ['Europe'],
//       },
//     },
//   ];
// }
