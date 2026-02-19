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

    async sendVerificationCode(email: string, code: string): Promise<boolean> {
        try {
            const fromEmail =
                this.configService.get('SMTP_FROM') ||
                this.configService.get('SMTP_USER');

            const mailOptions = {
                from: fromEmail,
                to: email,
                subject: 'Your Verification Code',
                html: this.getVerificationEmailTemplate(code)
            };

            await this.transporter.sendMail(mailOptions);
            this.logger.log(
                `Verification code email sent successfully to ${email}`
            );
            return true;
        } catch (error) {
            this.logger.error(
                `Failed to send verification code email to ${email}:`,
                error
            );
            return false;
        }
    }

    private getVerificationEmailTemplate(code: string): string {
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
            .code {
              font-size: 36px;
              font-weight: bold;
              letter-spacing: 8px;
              color: #2563eb;
              background-color: #fff;
              padding: 20px;
              border-radius: 8px;
              margin: 20px 0;
              border: 2px solid #2563eb;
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
            <h1>Client Portal Access</h1>
            <p>Your verification code is:</p>
            <div class="code">${code}</div>
            <p>This code will expire in 10 minutes.</p>
            <p>If you didn't request this code, please ignore this email.</p>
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
