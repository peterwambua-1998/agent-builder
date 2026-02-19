import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
    private readonly logger = new Logger(EmailService.name);
    private transporter: nodemailer.Transporter;

    constructor(private configService: ConfigService) {
        this.transporter = nodemailer.createTransport({
            host: this.configService.get('SMTP_HOST', 'smtp.gmail.com'),
            port: this.configService.get<number>('SMTP_PORT', 587),
            secure: this.configService.get<boolean>('SMTP_SECURE', false),
            auth: {
                user: this.configService.get('SMTP_USER'),
                pass: this.configService.get('SMTP_PASS')
            }
        });
    }

    async confirmTicketCreated(
        email: string,
        ticketNumber: string,
        subject: string,
        requesterName?: string
    ): Promise<boolean> {
        try {
            const fromEmail =
                this.configService.get('SMTP_FROM') ||
                this.configService.get('SMTP_USER');

            const mailOptions = {
                from: fromEmail,
                to: email,
                subject: `🎫 Ticket Created: ${ticketNumber}`,
                html: this.getTicketCreatedEmailTemplate(
                    ticketNumber,
                    subject,
                    requesterName
                )
            };

            await this.transporter.sendMail(mailOptions);
            this.logger.log(
                `Ticket creation email sent successfully to ${email}`
            );
            return true;
        } catch (error) {
            this.logger.error(
                `Failed to send ticket creation email to ${email}:`,
                error
            );
            return false;
        }
    }

    private getTicketCreatedEmailTemplate(
        ticketNumber: string,
        subject: string,
        requesterName?: string
    ): string {
        return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .container {
            background-color: #f9f9f9;
            border-radius: 10px;
            padding: 30px;
            text-align: center;
          }
          .ticket-number {
            font-size: 28px;
            font-weight: bold;
            letter-spacing: 2px;
            color: #2563eb;
            background-color: #fff;
            padding: 15px 20px;
            border-radius: 8px;
            margin: 20px 0;
            border: 2px solid #2563eb;
            display: inline-block;
          }
          .footer {
            margin-top: 30px;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>🎫 Ticket Created Successfully</h1>
          <p>Hello ${requesterName || 'Customer'},</p>
          <p>Your support ticket has been created successfully.</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <p>Your ticket number is:</p>
          <div class="ticket-number">${ticketNumber}</div>
          <p>Our support team will review your request and get back to you shortly.</p>
          <p>Thank you for reaching out to us.</p>
          <div class="footer">
            <p>This is an automated message, please do not reply.</p>
          </div>
        </div>
      </body>
    </html>
  `;
    }

    async verifyConnection(): Promise<boolean> {
        try {
            await this.transporter.verify();
            this.logger.log('Email service connection verified successfully');
            return true;
        } catch (error) {
            this.logger.error('Email service connection failed:', error);
            return false;
        }
    }
}
