import { Injectable, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { createTransport, type Transporter } from 'nodemailer';
import { Lead } from '../models/lead.model';
import { PotentialClient } from '../models/potential-client.model';
import { PotentialContact } from '../models/potential-contact.model';
import { LeadActivityService } from './lead-activity.service';

export interface SendEmailData {
    to: string;
    subject: string;
    body: string;
    isHtml?: boolean;
    leadId?: string;
    performedBy?: string;
}

@Injectable()
export class EmailService {
    private transporter: Transporter;

    constructor(
        @InjectModel(PotentialClient)
        private readonly potentialClient: typeof PotentialClient,
        @InjectModel(PotentialContact)
        private readonly potentialContact: typeof PotentialContact,
        private readonly configService: ConfigService,
        private readonly activityService: LeadActivityService,
        @Inject('ORDERS_SERVICE')
        private readonly ordersClient: ClientProxy
    ) {
        this.initializeTransporter();
    }

    private initializeTransporter() {
        this.transporter = createTransport({
            host: this.configService.get('SMTP_HOST') || 'smtp.gmail.com',
            port: parseInt(this.configService.get('SMTP_PORT') || '587'),
            secure: this.configService.get('SMTP_SECURE') === 'true',
            auth: {
                user: this.configService.get('SMTP_USER'),
                pass: this.configService.get('SMTP_PASS')
            }
        });
    }

    async sendEmail(
        emailData: SendEmailData
    ): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            const mailOptions = {
                from:
                    this.configService.get('SMTP_FROM') ||
                    this.configService.get('SMTP_USER'),
                to: emailData.to,
                subject: emailData.subject,
                ...(emailData.isHtml
                    ? { html: emailData.body }
                    : { text: emailData.body })
            };

            const info = await this.transporter.sendMail(mailOptions);

            // Log the email activity if leadId is provided
            if (emailData.leadId) {
                await this.activityService.logEmailActivity(emailData.leadId, {
                    subject: emailData.subject,
                    body: emailData.body,
                    direction: 'outbound',
                    performedBy: emailData.performedBy
                });
            }

            return {
                success: true,
                messageId: info.messageId
            };
        } catch (error) {
            console.error('Failed to send email:', error);
            return {
                success: false,
                error:
                    error instanceof Error
                        ? error.message
                        : 'Unknown error occurred'
            };
        }
    }

    async sendLeadEmail(
        lead: Lead,
        emailData: {
            subject: string;
            body: string;
            isHtml?: boolean;
        },
        performedBy: string
    ): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            let contactEmail: string | null = null;

            // SCENARIO 1: Lead has Potential Contact (new client)
            if (lead.potentialContactId) {
                const contact = await this.potentialContact.findByPk(
                    lead.potentialContactId
                );
                contactEmail = contact?.email || null;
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
                        contactEmail = contactResponse?.email || null;
                    } catch (error) {
                        console.error(
                            `Failed to fetch existing contact ${lead.existingContactId}:`,
                            error
                        );
                    }
                }
                // SCENARIO 3: New contact data (stored as JSON)
                else if (lead.newContactData) {
                    contactEmail = lead.newContactData.email || null;
                }
            }

            if (!contactEmail) {
                throw new Error('Contact email not found');
            }

            return this.sendEmail({
                to: contactEmail,
                subject: emailData.subject,
                body: emailData.body,
                isHtml: emailData.isHtml,
                leadId: lead.id,
                performedBy
            });
        } catch (error) {
            console.error('Failed to send lead email:', error);
            return {
                success: false,
                error:
                    error instanceof Error
                        ? error.message
                        : 'Failed to fetch contact email'
            };
        }
    }

    async verifyConnection(): Promise<boolean> {
        try {
            await this.transporter.verify();
            return true;
        } catch (error) {
            console.error('Email service connection failed:', error);
            return false;
        }
    }

    async sendTemplateEmail(
        lead: Lead,
        templateData: {
            templateType: 'welcome' | 'follow_up' | 'qualification' | 'custom';
            customSubject?: string;
            customBody?: string;
            variables?: Record<string, any>;
        },
        performedBy: string
    ): Promise<{ success: boolean; messageId?: string; error?: string }> {
        const emailContent = await this.generateEmailFromTemplate(
            lead,
            templateData
        );

        return this.sendLeadEmail(lead, emailContent, performedBy);
    }

    private async generateEmailFromTemplate(
        lead: Lead,
        templateData: {
            templateType: 'welcome' | 'follow_up' | 'qualification' | 'custom';
            customSubject?: string;
            customBody?: string;
            variables?: Record<string, any>;
        }
    ): Promise<{ subject: string; body: string; isHtml: boolean }> {
        try {
            let contactName = '';
            let contactPosition = '';
            let companyName = 'your organization';

            // SCENARIO 1: Lead has Potential Client/Contact (new client)
            if (lead.potentialClientId) {
                const contact = await this.potentialContact.findByPk(
                    lead.potentialContactId
                );
                const client = await this.potentialClient.findByPk(
                    lead.potentialClientId
                );

                contactName = contact?.name || '';
                contactPosition = contact?.position || '';
                companyName = client?.businessName || 'your organization';
            }
            // SCENARIO 2 & 3: Lead has Existing Client
            else if (lead.existingClientId) {
                // Fetch actual Client from Orders service
                try {
                    const clientResponse = await firstValueFrom(
                        this.ordersClient.send('orders.clients.findOne', {
                            id: lead.existingClientId
                        })
                    );
                    companyName =
                        clientResponse?.businessName || 'your organization';
                } catch (error) {
                    console.error(
                        `Failed to fetch existing client ${lead.existingClientId}:`,
                        error
                    );
                }

                // SCENARIO 2: Existing contact
                if (lead.existingContactId) {
                    try {
                        const contactResponse = await firstValueFrom(
                            this.ordersClient.send('orders.contacts.findOne', {
                                id: lead.existingContactId,
                                userId: lead.createdBy
                            })
                        );
                        contactName = contactResponse?.name || '';
                        contactPosition = contactResponse?.position || '';
                    } catch (error) {
                        console.error(
                            `Failed to fetch existing contact ${lead.existingContactId}:`,
                            error
                        );
                    }
                }
                // SCENARIO 3: New contact data (stored as JSON)
                else if (lead.newContactData) {
                    contactName = lead.newContactData.name || '';
                    contactPosition = lead.newContactData.position || '';
                }
            }

            // Parse contact name (assuming format is "FirstName LastName")
            const nameParts = contactName.split(' ');
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';

            const variables = {
                firstName,
                lastName,
                company: companyName,
                jobTitle: contactPosition,
                ...templateData.variables
            };

            let subject: string;
            let body: string;

            switch (templateData.templateType) {
                case 'welcome':
                    subject = `Welcome ${variables.firstName}! Let's discuss your needs`;
                    body = `Hi ${variables.firstName},

Thank you for your interest in our services! I noticed you're ${variables.jobTitle ? `working as ${variables.jobTitle} at ` : 'with '}${variables.company}.

I'd love to learn more about your current challenges and see how we can help. Would you be available for a brief 15-minute call this week?

Best regards,
[Your Name]`;
                    break;

                case 'follow_up':
                    subject = `Following up on our conversation - ${variables.firstName}`;
                    body = `Hi ${variables.firstName},

I wanted to follow up on our previous conversation about your needs at ${variables.company}.

Do you have any questions about what we discussed? I'm here to help and would be happy to provide additional information or schedule a demo.

Looking forward to hearing from you.

Best regards,
[Your Name]`;
                    break;

                case 'qualification':
                    subject = `Understanding your requirements - ${variables.company}`;
                    body = `Hi ${variables.firstName},

I hope this email finds you well. I'd like to better understand your specific requirements and how we can best assist ${variables.company}.

Could we schedule a brief call to discuss:
- Your current challenges
- Your timeline for implementation
- Your budget considerations

This will help me provide you with the most relevant solutions.

Best regards,
[Your Name]`;
                    break;

                case 'custom':
                    subject =
                        templateData.customSubject ||
                        `Message for ${variables.firstName}`;
                    body = templateData.customBody || 'Custom message content';
                    break;

                default:
                    subject = `Message for ${variables.firstName}`;
                    body = 'Default message content';
            }

            // Replace variables in the content
            Object.entries(variables).forEach(([key, value]) => {
                const placeholder = `{{${key}}}`;
                subject = subject.replace(new RegExp(placeholder, 'g'), value);
                body = body.replace(new RegExp(placeholder, 'g'), value);
            });

            return {
                subject,
                body,
                isHtml: false
            };
        } catch (error) {
            console.error('Failed to generate email from template:', error);
            // Return default template if contact fetch fails
            return {
                subject: templateData.customSubject || 'Message',
                body: templateData.customBody || 'Default message content',
                isHtml: false
            };
        }
    }
}
