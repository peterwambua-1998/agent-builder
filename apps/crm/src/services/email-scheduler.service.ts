// import { Injectable } from '@nestjs/common';
// import { InjectModel } from '@nestjs/sequelize';
// import { Cron, CronExpression } from '@nestjs/schedule';
// import { Op } from 'sequelize'; // Add this import
// import { ScheduledEmail, ScheduledEmailStatus } from '../models/scheduled-email.model';
// import { Lead } from '../models/lead.model';
// import { EmailService } from './email.service';
// import { LeadActivityService } from './lead-activity.service';
// import { EventEmitter2 } from '@nestjs/event-emitter';

// export interface ScheduleEmailData {
//   leadId: string;
//   subject: string;
//   body: string;
//   isHtml?: boolean;
//   scheduledAt: Date;
//   createdBy: string;
//   templateType?: string;
//   templateVariables?: Record<string, any>;
// }

// @Injectable()
// export class EmailSchedulerService {
//   constructor(
//     @InjectModel(ScheduledEmail)
//     private readonly scheduledEmailModel: typeof ScheduledEmail,
//     @InjectModel(Lead)
//     private readonly leadModel: typeof Lead,
//     private readonly emailService: EmailService,
//     private readonly activityService: LeadActivityService,
//     private readonly eventEmitter: EventEmitter2,
//   ) {}

//   async scheduleEmail(data: ScheduleEmailData): Promise<ScheduledEmail> {
//     // Validate that the scheduled time is in the future
//     if (new Date(data.scheduledAt) <= new Date()) {
//       throw new Error('Scheduled time must be in the future');
//     }

//     // Verify lead exists
//     const lead = await this.leadModel.findByPk(data.leadId);
//     if (!lead) {
//       throw new Error(`Lead with ID ${data.leadId} not found`);
//     }

//     const scheduledEmail = await this.scheduledEmailModel.create({
//       leadId: data.leadId,
//       subject: data.subject,
//       body: data.body,
//       isHtml: data.isHtml || false,
//       scheduledAt: data.scheduledAt,
//       createdBy: data.createdBy,
//       status: ScheduledEmailStatus.PENDING,
//       metadata: {
//         templateType: data.templateType,
//         templateVariables: data.templateVariables,
//         retryCount: 0,
//         originalScheduledAt: data.scheduledAt,
//       },
//     });

//     // Log scheduling activity
//     await this.activityService.createActivity({
//       leadId: data.leadId,
//       type: 'EMAIL',
//       title: `Email Scheduled: ${data.subject}`,
//       description: `Email scheduled to be sent at ${data.scheduledAt.toLocaleString()}`,
//       metadata: {
//         scheduledEmailId: scheduledEmail.id,
//         scheduledAt: data.scheduledAt,
//         action: 'scheduled',
//       },
//       performedBy: data.createdBy,
//     });

//     this.eventEmitter.emit('email.scheduled', {
//       scheduledEmail,
//       lead,
//       createdBy: data.createdBy,
//     });

//     return scheduledEmail;
//   }

//   async cancelScheduledEmail(id: string, cancelledBy: string): Promise<void> {
//     const scheduledEmail = await this.scheduledEmailModel.findByPk(id, {
//       include: [Lead],
//     });

//     if (!scheduledEmail) {
//       throw new Error('Scheduled email not found');
//     }

//     if (scheduledEmail.status !== ScheduledEmailStatus.PENDING) {
//       throw new Error('Can only cancel pending emails');
//     }

//     await scheduledEmail.update({
//       status: ScheduledEmailStatus.CANCELLED,
//       metadata: {
//         ...scheduledEmail.metadata,
//         cancelledBy,
//         cancelledAt: new Date(),
//       },
//     });

//     // Log cancellation activity
//     await this.activityService.createActivity({
//       leadId: scheduledEmail.leadId,
//       type: 'EMAIL',
//       title: `Scheduled Email Cancelled: ${scheduledEmail.subject}`,
//       description: 'Scheduled email was cancelled before sending',
//       metadata: {
//         scheduledEmailId: scheduledEmail.id,
//         action: 'cancelled',
//         cancelledBy,
//       },
//       performedBy: cancelledBy,
//     });

//     this.eventEmitter.emit('email.cancelled', {
//       scheduledEmail,
//       cancelledBy,
//     });
//   }

//   async rescheduleEmail(id: string, newScheduledAt: Date, rescheduledBy: string): Promise<ScheduledEmail> {
//     const scheduledEmail = await this.scheduledEmailModel.findByPk(id);

//     if (!scheduledEmail) {
//       throw new Error('Scheduled email not found');
//     }

//     if (scheduledEmail.status !== ScheduledEmailStatus.PENDING) {
//       throw new Error('Can only reschedule pending emails');
//     }

//     if (newScheduledAt <= new Date()) {
//       throw new Error('New scheduled time must be in the future');
//     }

//     const oldScheduledAt = scheduledEmail.scheduledAt;

//     await scheduledEmail.update({
//       scheduledAt: newScheduledAt,
//       metadata: {
//         ...scheduledEmail.metadata,
//         previousScheduledAt: oldScheduledAt,
//         rescheduledBy,
//         rescheduledAt: new Date(),
//       },
//     });

//     // Log rescheduling activity
//     await this.activityService.createActivity({
//       leadId: scheduledEmail.leadId,
//       type: 'EMAIL',
//       title: `Email Rescheduled: ${scheduledEmail.subject}`,
//       description: `Email rescheduled from ${oldScheduledAt.toLocaleString()} to ${newScheduledAt.toLocaleString()}`,
//       metadata: {
//         scheduledEmailId: scheduledEmail.id,
//         action: 'rescheduled',
//         oldScheduledAt,
//         newScheduledAt,
//       },
//       performedBy: rescheduledBy,
//     });

//     return scheduledEmail;
//   }

//   async getScheduledEmails(leadId?: string, status?: ScheduledEmailStatus): Promise<ScheduledEmail[]> {
//     const where: any = {};
//     if (leadId) where.leadId = leadId;
//     if (status) where.status = status;

//     return this.scheduledEmailModel.findAll({
//       where,
//       include: [Lead],
//       order: [['scheduledAt', 'ASC']],
//     });
//   }

//   // Cron job to process scheduled emails every minute
//   @Cron(CronExpression.EVERY_MINUTE)
//   async processScheduledEmails(): Promise<void> {
//     const now = new Date();

//     const pendingEmails = await this.scheduledEmailModel.findAll({
//       where: {
//         status: ScheduledEmailStatus.PENDING,
//         scheduledAt: {
//           [Op.lte]: now, // Fixed: Use proper Sequelize operator
//         },
//       },
//       include: [Lead],
//       limit: 10, // Process in batches
//     });

//     console.log(`Processing ${pendingEmails.length} scheduled emails`);

//     for (const scheduledEmail of pendingEmails) {
//       await this.processSingleScheduledEmail(scheduledEmail);
//     }
//   }

//   // Cron job to retry failed emails every 30 minutes
//   @Cron(CronExpression.EVERY_30_MINUTES)
//   async retryFailedEmails(): Promise<void> {
//     const now = new Date();

//     const failedEmails = await this.scheduledEmailModel.findAll({
//       where: {
//         status: ScheduledEmailStatus.FAILED,
//         retryCount: {
//           [Op.lt]: 3, // Fixed: Use proper Sequelize operator
//         },
//         nextRetryAt: {
//           [Op.lte]: now, // Fixed: Use proper Sequelize operator
//         },
//       },
//       include: [Lead],
//       limit: 5, // Process in smaller batches for retries
//     });

//     console.log(`Retrying ${failedEmails.length} failed emails`);

//     for (const scheduledEmail of failedEmails) {
//       await this.processSingleScheduledEmail(scheduledEmail, true);
//     }
//   }

//   private async processSingleScheduledEmail(scheduledEmail: ScheduledEmail, isRetry = false): Promise<void> {
//     try {
//       if (!scheduledEmail.lead) {
//         throw new Error('Lead not found for scheduled email');
//       }

//       // Send the email
//       const result = await this.emailService.sendLeadEmail(
//         scheduledEmail.lead,
//         {
//           subject: scheduledEmail.subject,
//           body: scheduledEmail.body,
//           isHtml: scheduledEmail.isHtml,
//         },
//         scheduledEmail.createdBy
//       );

//       if (result.success) {
//         // Mark as sent
//         await scheduledEmail.update({
//           status: ScheduledEmailStatus.SENT,
//           sentAt: new Date(),
//           metadata: {
//             ...scheduledEmail.metadata,
//             messageId: result.messageId,
//             sentAt: new Date(),
//           },
//         });

//         // Log successful sending
//         await this.activityService.createActivity({
//           leadId: scheduledEmail.leadId,
//           type: 'EMAIL',
//           title: `Scheduled Email Sent: ${scheduledEmail.subject}`,
//           description: isRetry ? 'Scheduled email sent successfully after retry' : 'Scheduled email sent successfully',
//           metadata: {
//             scheduledEmailId: scheduledEmail.id,
//             messageId: result.messageId,
//             action: 'sent',
//             isRetry,
//           },
//           performedBy: scheduledEmail.createdBy,
//           isAutomated: true,
//         });

//         this.eventEmitter.emit('email.sent', {
//           scheduledEmail,
//           lead: scheduledEmail.lead,
//           isRetry,
//         });

//       } else {
//         throw new Error(result.error || 'Unknown error sending email');
//       }

//     } catch (error) {
//       console.error(`Failed to send scheduled email ${scheduledEmail.id}:`, error.message);

//       const newRetryCount = (scheduledEmail.retryCount || 0) + 1;
//       const maxRetries = 3;

//       if (newRetryCount >= maxRetries) {
//         // Mark as permanently failed
//         await scheduledEmail.update({
//           status: ScheduledEmailStatus.FAILED,
//           errorMessage: error.message,
//           retryCount: newRetryCount,
//           metadata: {
//             ...scheduledEmail.metadata,
//             finalFailureAt: new Date(),
//             maxRetriesReached: true,
//           },
//         });

//         // Log permanent failure
//         await this.activityService.createActivity({
//           leadId: scheduledEmail.leadId,
//           type: 'EMAIL',
//           title: `Scheduled Email Failed: ${scheduledEmail.subject}`,
//           description: `Scheduled email failed permanently after ${maxRetries} attempts: ${error.message}`,
//           metadata: {
//             scheduledEmailId: scheduledEmail.id,
//             error: error.message,
//             retryCount: newRetryCount,
//             action: 'failed_permanently',
//           },
//           performedBy: scheduledEmail.createdBy,
//           isAutomated: true,
//         });

//       } else {
//         // Schedule for retry (exponential backoff)
//         const nextRetryAt = new Date();
//         nextRetryAt.setMinutes(nextRetryAt.getMinutes() + (Math.pow(2, newRetryCount) * 15)); // 15, 30, 60 minutes

//         await scheduledEmail.update({
//           status: ScheduledEmailStatus.FAILED,
//           errorMessage: error.message,
//           retryCount: newRetryCount,
//           nextRetryAt,
//           metadata: {
//             ...scheduledEmail.metadata,
//             lastFailureAt: new Date(),
//             nextRetryScheduled: nextRetryAt,
//           },
//         });

//         console.log(`Scheduled email ${scheduledEmail.id} for retry at ${nextRetryAt.toISOString()}`);
//       }

//       this.eventEmitter.emit('email.failed', {
//         scheduledEmail,
//         error: error.message,
//         retryCount: newRetryCount,
//         willRetry: newRetryCount < maxRetries,
//       });
//     }
//   }

//   async getUpcomingEmails(leadId?: string, limit = 10): Promise<ScheduledEmail[]> {
//     const where: any = {
//       status: ScheduledEmailStatus.PENDING,
//       scheduledAt: {
//         [Op.gt]: new Date(), // Fixed: Use proper Sequelize operator
//       },
//     };

//     if (leadId) {
//       where.leadId = leadId;
//     }

//     return this.scheduledEmailModel.findAll({
//       where,
//       include: [Lead],
//       order: [['scheduledAt', 'ASC']],
//       limit,
//     });
//   }

//   async getEmailHistory(leadId: string): Promise<ScheduledEmail[]> {
//     return this.scheduledEmailModel.findAll({
//       where: { leadId },
//       include: [Lead],
//       order: [['createdAt', 'DESC']],
//     });
//   }
// }
