import { Injectable, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Lead } from '../models/lead.model';
import { LeadFollowUp } from '../models/lead-follow-up.model';
import { PotentialClient } from '../models/potential-client.model';
import { PotentialContact } from '../models/potential-contact.model';
import { EmailService } from './email.service';

@Injectable()
export class NotificationService {
    constructor(
        @InjectModel(PotentialClient)
        private readonly potentialClient: typeof PotentialClient,
        @InjectModel(PotentialContact)
        private readonly potentialContact: typeof PotentialContact,
        @Inject('AUTH_SERVICE') private readonly authClient: ClientProxy,
        @Inject('ORDERS_SERVICE') private readonly ordersClient: ClientProxy,
        @Inject('ADMIN_SERVICE')
        private readonly adminClient: ClientProxy,
        private readonly emailService: EmailService
    ) { }

    private async getContactDetails(
        lead: Lead
    ): Promise<{
        name: string;
        email: string;
        phone: string;
        position: string;
    }> {
        try {
            let name = 'Unknown Contact';
            let email = '';
            let phone = 'Not provided';
            let position = 'Not specified';

            // SCENARIO 1: Lead has Potential Contact (new client)
            if (lead.potentialContactId) {
                const contact = await this.potentialContact.findByPk(
                    lead.potentialContactId
                );
                name = contact?.name || 'Unknown Contact';
                email = contact?.email || '';
                phone = contact?.phone || 'Not provided';
                position = contact?.position || 'Not specified';
            }
            // SCENARIO 2 & 3: Lead has Existing Client
            else if (lead.existingClientId) {
                // SCENARIO 2: Existing contact
                if (lead.existingContactId) {
                    try {
                        const contactResponse = await firstValueFrom(
                            this.ordersClient.send('orders.contacts.findOne', {
                                id: lead.existingContactId,
                                userId: lead.createdBy
                            })
                        );
                        name = contactResponse?.name || 'Unknown Contact';
                        email = contactResponse?.email || '';
                        phone = contactResponse?.phone || 'Not provided';
                        position = contactResponse?.position || 'Not specified';
                    } catch (error) {
                        console.error(
                            `Failed to fetch existing contact ${lead.existingContactId}:`,
                            error
                        );
                    }
                }
                // SCENARIO 3: New contact data (stored as JSON)
                else if (lead.newContactData) {
                    name = lead.newContactData.name || 'Unknown Contact';
                    email = lead.newContactData.email || '';
                    phone = lead.newContactData.phone || 'Not provided';
                    position = lead.newContactData.position || 'Not specified';
                }
            }

            return {
                name,
                email,
                phone,
                position
            };
        } catch (error) {
            console.error('Failed to fetch contact details:', error);
            return {
                name: 'Unknown Contact',
                email: '',
                phone: 'Not provided',
                position: 'Not specified'
            };
        }
    }
    async notifyLeadAssignment(
        lead: Lead,
        assignedToId: string,
        assignedBy?: string
    ): Promise<void> {
        try {
            // Get member details
            const memberResponse = await firstValueFrom(
                this.authClient.send('members.findOne', {
                    id: assignedToId,
                    userId: lead.createdBy || assignedBy
                })
            );

            if (!memberResponse.success || !memberResponse.data) {
                console.error(
                    'Failed to get member details for assignment notification'
                );
                return;
            }

            const member = memberResponse.data;

            // Send assignment email
            setImmediate(async () => {
                await this.sendAssignmentEmail(lead, member);
            });

            // Get lead contact details
            const contact = await this.getContactDetails(lead);
            const leadName = contact?.name || 'Unnamed Lead';
            const memberFirstName = member.firstName || 'Member';

            // Emit notification
            try {
                this.adminClient.emit('notifications.create', {
                    createNotificationDto: {
                        projectId: lead.projectId,
                        userId: assignedBy,
                        memberId: assignedToId,
                        type: 'LEAD_ASSIGNED',
                        title: `Assigned Lead: ${leadName}`,
                        message: `Hi ${memberFirstName}, you have been assigned to lead "${leadName}".`,
                        relatedEntityId: lead.id,
                        actionUrl: `/projects/${lead.projectId}/leads/${lead.id}`,
                        metadata: {
                            leadId: lead.id,
                            assignedBy
                        }
                    },
                    userId: assignedToId
                });
            } catch (notificationError) {
                console.error(
                    `Failed to send lead assignment notification: ${notificationError.message}`
                );
            }
        } catch (error) {
            console.error('Failed to send assignment notification:', error);
        }
    }

    private async sendAssignmentEmail(lead: Lead, member: any): Promise<void> {
        const contact = await this.getContactDetails(lead);

        const emailSubject = `New Lead Assigned: ${contact.name}`;

        const emailBody = `Hi ${member.firstName},

You have been assigned a new lead:

Lead Details:
- Name: ${contact.name}
- Email: ${contact.email}
- Phone: ${contact.phone}
- Source: ${lead.source.replace('_', ' ')}
- Score: ${lead.score}/100

${lead.notes ? `Notes: ${lead.notes}` : ''}

${lead.communicationChannel ? `Preferred Communication: ${lead.communicationChannel}` : ''}

Please review the lead details and follow up accordingly.

Best regards,
Lead Management System`;

        await this.emailService.sendEmail({
            to: member.email,
            subject: emailSubject,
            body: emailBody,
            isHtml: false
        });
    }

    async notifyLeadReassignment(
        lead: Lead,
        fromMemberId: string,
        toMemberId: string,
        reassignedBy?: string
    ): Promise<void> {
        try {
            // Get both member details
            const [fromMemberResponse, toMemberResponse] = await Promise.all([
                firstValueFrom(
                    this.authClient.send('members.findOne', {
                        id: fromMemberId,
                        userId: lead.createdBy || reassignedBy
                    })
                ),
                firstValueFrom(
                    this.authClient.send('members.findOne', {
                        id: toMemberId,
                        userId: lead.createdBy || reassignedBy
                    })
                )
            ]);

            if (toMemberResponse.success && toMemberResponse.data) {
                await this.sendAssignmentEmail(lead, toMemberResponse.data);
            }

            // Optionally notify the previous assignee
            if (fromMemberResponse.success && fromMemberResponse.data) {
                await this.sendUnassignmentEmail(lead, fromMemberResponse.data);
            }
        } catch (error) {
            console.error('Failed to send reassignment notification:', error);
        }
    }

    private async sendUnassignmentEmail(
        lead: Lead,
        member: any
    ): Promise<void> {
        const contact = await this.getContactDetails(lead);

        const emailSubject = `Lead Reassigned: ${contact.name}`;

        const emailBody = `Hi ${member.firstName},

The lead "${contact.name}" has been reassigned to another team member.

Thank you for your work on this lead.

Best regards,
Lead Management System`;

        await this.emailService.sendEmail({
            to: member.email,
            subject: emailSubject,
            body: emailBody,
            isHtml: false
        });
    }

    async notifyLeadStatusChange(
        lead: Lead,
        oldStatus: string,
        newStatus: string,
        changedBy?: string
    ): Promise<void> {
        if (!lead.assignedTo) return;

        try {
            // Get assigned member details
            const memberResponse = await firstValueFrom(
                this.authClient.send('members.findOne', {
                    id: lead.assignedTo,
                    userId: lead.createdBy || changedBy
                })
            );

            if (!memberResponse.success || !memberResponse.data) {
                return;
            }

            const member = memberResponse.data;
            const contact = await this.getContactDetails(lead);

            const emailSubject = `Lead Status Updated: ${contact.name}`;

            const emailBody = `Hi ${member.firstName},

The status of your assigned lead has been updated:

Lead: ${contact.name}
Previous Status: ${oldStatus}
New Status: ${newStatus}

${newStatus === 'QUALIFIED' ? 'Great work! This lead is now qualified for further engagement.' : ''}
${newStatus === 'CONVERTED' ? 'Congratulations! This lead has been successfully converted.' : ''}
${newStatus === 'LOST' ? 'This lead has been marked as lost. Please review what we can learn for future leads.' : ''}

Best regards,
Lead Management System`;

            await this.emailService.sendEmail({
                to: member.email,
                subject: emailSubject,
                body: emailBody,
                isHtml: false
            });
        } catch (error) {
            console.error('Failed to send status change notification:', error);
        }
    }

    async notifyFollowUpAssigned(
        followUp: LeadFollowUp,
        assignedBy?: string
    ): Promise<void> {
        try {
            console.log('followUp', followUp);
            console.log('assignedBy', assignedBy);

            // Get member details from auth service
            const memberResponse = await firstValueFrom(
                this.authClient.send('members.findOne', {
                    id: followUp.assignedTo,
                    userId: followUp.createdBy || assignedBy
                })
            );

            if (!memberResponse.success || !memberResponse.data) {
                console.error(
                    'Failed to get member details for follow-up assignment notification'
                );
                return;
            }

            const member = memberResponse.data;

            // Get lead details
            await followUp.reload({ include: [{ model: Lead }] });
            const lead = followUp.lead;
            const contact = await this.getContactDetails(lead);

            const emailSubject = `Follow-up Assignment: ${contact.name}`;

            const emailBody = `Hi ${member.firstName},

You have been assigned a follow-up task:

Lead Details:
- Name: ${contact.name}
- Email: ${contact.email}
- Phone: ${contact.phone}

Follow-up Details:
- Channel: ${followUp.channel}
- Scheduled Date: ${followUp.scheduledDate.toLocaleDateString()} at ${followUp.scheduledDate.toLocaleTimeString()}
- Priority: ${followUp.priority}
${followUp.reminderMinutes ? `- Reminder: ${followUp.reminderMinutes} minutes before` : ''}
${followUp.notes ? `- Notes: ${followUp.notes}` : ''}
${followUp.expectedOutcome ? `- Expected Outcome: ${followUp.expectedOutcome}` : ''}

Please make sure to complete this follow-up on time.

Best regards,
Lead Management System`;

            let e = await this.emailService.sendEmail({
                to: member.email,
                subject: emailSubject,
                body: emailBody,
                isHtml: false
            });

            console.log('e', e);
        } catch (error) {
            console.error(
                'Failed to send follow-up assignment notification:',
                error
            );
        }
    }

    async sendFollowUpReminder(followUp: LeadFollowUp): Promise<void> {
        try {
            // Get member details from auth service
            const memberResponse = await firstValueFrom(
                this.authClient.send('members.findOne', {
                    id: followUp.assignedTo,
                    userId: followUp.createdBy
                })
            );

            if (!memberResponse.success || !memberResponse.data) {
                console.error(
                    'Failed to get member details for follow-up reminder'
                );
                return;
            }

            const member = memberResponse.data;
            const lead = followUp.lead;
            const contact = await this.getContactDetails(lead);

            const emailSubject = `Reminder: Follow-up Due Soon - ${contact.name}`;

            const timeUntilDue = Math.ceil(
                (followUp.scheduledDate.getTime() - new Date().getTime()) /
                (1000 * 60)
            );

            const emailBody = `Hi ${member.firstName},

This is a reminder that you have a follow-up due ${timeUntilDue > 0 ? `in ${timeUntilDue} minutes` : 'now'}:

Lead Details:
- Name: ${contact.name}
- Email: ${contact.email}
- Phone: ${contact.phone}

Follow-up Details:
- Channel: ${followUp.channel}
- Scheduled Time: ${followUp.scheduledDate.toLocaleDateString()} at ${followUp.scheduledDate.toLocaleTimeString()}
- Priority: ${followUp.priority}
${followUp.notes ? `- Notes: ${followUp.notes}` : ''}
${followUp.expectedOutcome ? `- Expected Outcome: ${followUp.expectedOutcome}` : ''}

Please complete this follow-up as scheduled.

Best regards,
Lead Management System`;

            await this.emailService.sendEmail({
                to: member.email,
                subject: emailSubject,
                body: emailBody,
                isHtml: false
            });
        } catch (error) {
            console.error('Failed to send follow-up reminder:', error);
        }
    }

    async notifyOverdueFollowUp(followUp: LeadFollowUp): Promise<void> {
        try {
            // Get member details from auth service
            const memberResponse = await firstValueFrom(
                this.authClient.send('members.findOne', {
                    id: followUp.assignedTo,
                    userId: followUp.createdBy
                })
            );

            if (!memberResponse.success || !memberResponse.data) {
                console.error(
                    'Failed to get member details for overdue follow-up notification'
                );
                return;
            }

            const member = memberResponse.data;
            const lead = followUp.lead;
            const contact = await this.getContactDetails(lead);

            const emailSubject = `OVERDUE: Follow-up Missed - ${contact.name}`;

            const hoursOverdue = Math.floor(
                (new Date().getTime() - followUp.scheduledDate.getTime()) /
                (1000 * 60 * 60)
            );

            const emailBody = `Hi ${member.firstName},

You have a follow-up that is overdue by ${hoursOverdue} hours:

Lead Details:
- Name: ${contact.name}
- Email: ${contact.email}
- Phone: ${contact.phone}

Follow-up Details:
- Channel: ${followUp.channel}
- Was Due: ${followUp.scheduledDate.toLocaleDateString()} at ${followUp.scheduledDate.toLocaleTimeString()}
- Priority: ${followUp.priority}
${followUp.notes ? `- Notes: ${followUp.notes}` : ''}

Please complete this follow-up as soon as possible or update its status.

Best regards,
Lead Management System`;

            await this.emailService.sendEmail({
                to: member.email,
                subject: emailSubject,
                body: emailBody,
                isHtml: false
            });
        } catch (error) {
            console.error(
                'Failed to send overdue follow-up notification:',
                error
            );
        }
    }
}
