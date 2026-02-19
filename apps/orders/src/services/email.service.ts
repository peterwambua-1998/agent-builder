import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

export interface SendInvoiceEmailData {
    to: string;
    invoiceNumber: string;
    invoiceDate: string;
    dueDate: string;
    totalAmount: string;
    currency: string;
    orderNumber: string;
    clientName: string;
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

    async sendInvoiceEmail(
        data: SendInvoiceEmailData
    ): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            const htmlBody = this.generateInvoiceEmailTemplate(data);

            const mailOptions = {
                from:
                    this.configService.get('SMTP_FROM') ||
                    this.configService.get('SMTP_USER'),
                to: data.to,
                subject: `Invoice ${data.invoiceNumber} from Koden Solutions`,
                html: htmlBody
            };

            const info = await this.transporter.sendMail(mailOptions);

            return {
                success: true,
                messageId: info.messageId
            };
        } catch (error) {
            console.error('Failed to send invoice email:', error);
            return {
                success: false,
                error:
                    error instanceof Error
                        ? error.message
                        : 'Unknown error occurred'
            };
        }
    }

    private generateInvoiceEmailTemplate(data: SendInvoiceEmailData): string {
        return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background-color: #4F46E5;
            color: white;
            padding: 20px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background-color: #f9f9f9;
            padding: 30px;
            border: 1px solid #e0e0e0;
            border-top: none;
          }
          .invoice-details {
            background-color: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #e0e0e0;
          }
          .detail-row:last-child {
            border-bottom: none;
          }
          .label {
            font-weight: 600;
            color: #666;
          }
          .value {
            color: #333;
          }
          .total {
            font-size: 1.2em;
            font-weight: bold;
            color: #4F46E5;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            color: #666;
            font-size: 0.9em;
          }
          .button {
            display: inline-block;
            background-color: #4F46E5;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Invoice</h1>
        </div>
        <div class="content">
          <p>Dear ${data.clientName},</p>

          <p>Thank you for your business! Please find the details of your invoice below:</p>

          <div class="invoice-details">
            <div class="detail-row">
              <span class="label">Invoice Number:</span>
              <span class="value">${data.invoiceNumber}</span>
            </div>
            <div class="detail-row">
              <span class="label">Order Number:</span>
              <span class="value">${data.orderNumber}</span>
            </div>
            <div class="detail-row">
              <span class="label">Client:</span>
              <span class="value">${data.clientName}</span>
            </div>
            <div class="detail-row">
              <span class="label">Invoice Date:</span>
              <span class="value">${new Date(data.invoiceDate).toLocaleDateString()}</span>
            </div>
            <div class="detail-row">
              <span class="label">Due Date:</span>
              <span class="value">${new Date(data.dueDate).toLocaleDateString()}</span>
            </div>
            <div class="detail-row">
              <span class="label">Total Amount:</span>
              <span class="value total">${data.currency} ${parseFloat(data.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>

          <p>If you have any questions about this invoice, please don't hesitate to contact us.</p>

          <p>Best regards,<br>Koden Solutions Team</p>
        </div>

        <div class="footer">
          <p>This is an automated email. Please do not reply directly to this message.</p>
        </div>
      </body>
      </html>
    `;
    }

    async sendOrderConfirmationWithPortalAccess(data: {
        to: string;
        contactName: string;
        invoiceNumber: string;
        orderNumber: string;
        totalAmount: string;
        currency: string;
        clientPortalUrl: string;
    }): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            const htmlBody = this.generateOrderConfirmationEmailTemplate(data);

            const mailOptions = {
                from:
                    this.configService.get('SMTP_FROM') ||
                    this.configService.get('SMTP_USER'),
                to: data.to,
                subject: `Order Confirmed - ${data.orderNumber}`,
                html: htmlBody
            };

            const info = await this.transporter.sendMail(mailOptions);

            return {
                success: true,
                messageId: info.messageId
            };
        } catch (error) {
            console.error('Failed to send order confirmation email:', error);
            return {
                success: false,
                error:
                    error instanceof Error
                        ? error.message
                        : 'Unknown error occurred'
            };
        }
    }

    private generateOrderConfirmationEmailTemplate(data: {
        contactName: string;
        invoiceNumber: string;
        orderNumber: string;
        totalAmount: string;
        currency: string;
        clientPortalUrl: string;
    }): string {
        return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background-color: #10B981;
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
          }
          .header .checkmark {
            font-size: 48px;
            margin-bottom: 10px;
          }
          .content {
            background-color: #f9f9f9;
            padding: 30px;
            border: 1px solid #e0e0e0;
            border-top: none;
          }
          .order-details {
            background-color: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #e0e0e0;
          }
          .detail-row:last-child {
            border-bottom: none;
          }
          .label {
            font-weight: 600;
            color: #666;
          }
          .value {
            color: #333;
          }
          .total {
            font-size: 1.2em;
            font-weight: bold;
            color: #10B981;
          }
          .portal-section {
            background-color: #EEF2FF;
            border-left: 4px solid #4F46E5;
            padding: 20px;
            margin: 20px 0;
            border-radius: 4px;
          }
          .portal-section h3 {
            margin-top: 0;
            color: #4F46E5;
          }
          .button {
            display: inline-block;
            background-color: #4F46E5;
            color: white !important;
            padding: 14px 32px;
            text-decoration: none;
            border-radius: 6px;
            margin: 15px 0;
            font-weight: 600;
            text-align: center;
          }
          .button:hover {
            background-color: #4338CA;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e0e0e0;
            color: #666;
            font-size: 0.9em;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="checkmark">✓</div>
          <h1>Payment Successful!</h1>
          <p style="margin: 10px 0 0 0;">Your order has been confirmed</p>
        </div>
        <div class="content">
          <p>Dear ${data.contactName},</p>

          <p>Thank you for your payment! Your order has been successfully processed and confirmed.</p>

          <div class="order-details">
            <div class="detail-row">
              <span class="label">Order Number:</span>
              <span class="value">${data.orderNumber}</span>
            </div>
            <div class="detail-row">
              <span class="label">Invoice Number:</span>
              <span class="value">${data.invoiceNumber}</span>
            </div>
            <div class="detail-row">
              <span class="label">Total Amount:</span>
              <span class="value total">${data.currency} ${parseFloat(data.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div class="portal-section">
            <h3>📋 View Your Orders</h3>
            <p>You can view all your orders, track their status, and access your invoices through our Client Portal:</p>
            <div style="text-align: center;">
              <a href="${data.clientPortalUrl}" class="button">Access Client Portal</a>
            </div>
            <p style="margin-top: 15px; font-size: 0.9em; color: #666;">
              Click the button above or copy this link to your browser:<br>
              <strong>${data.clientPortalUrl}</strong>
            </p>
          </div>

          <p>We appreciate your business and look forward to serving you again!</p>

          <p>Best regards,<br>Koden Solutions Team</p>
        </div>

        <div class="footer">
          <p>This is an automated email confirmation. Please do not reply directly to this message.</p>
          <p>If you have any questions, please contact our support team.</p>
        </div>
      </body>
      </html>
    `;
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
