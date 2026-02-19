import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

export interface SendEmailData {
    to: string;
    subject: string;
    body: string;
    isHtml?: boolean;
    qrCodeImage?: string;
}

@Injectable()
export class EmailService {
    private transporter: Transporter;

    constructor(private readonly configService: ConfigService) {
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
            const mailOptions: any = {
                from:
                    this.configService.get('SMTP_FROM') ||
                    this.configService.get('SMTP_USER'),
                to: emailData.to,
                subject: emailData.subject
            };

            if (emailData.qrCodeImage) {
                mailOptions.html = `
          <p>${emailData.body.replace(/\n/g, '<br>')}</p>
          <br>
          <img src="cid:qrcode" alt="QR Code" />
        `;
                mailOptions.attachments = [
                    {
                        filename: 'qrcode.png',
                        path: emailData.qrCodeImage,
                        cid: 'qrcode'
                    }
                ];
            } else {
                mailOptions.text = emailData.body;
            }

            const info = await this.transporter.sendMail(mailOptions);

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

    async verifyConnection(): Promise<boolean> {
        try {
            await this.transporter.verify();
            return true;
        } catch (error) {
            console.error('Email service connection failed:', error);
            return false;
        }
    }
}
