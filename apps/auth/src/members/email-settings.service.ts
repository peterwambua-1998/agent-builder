import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import * as nodemailer from 'nodemailer';

export interface IEmailSettings {
  smtpConfig: {
    server: string;
    port: number;
    security: string;
    username: string;
    password: string;
  };
  senderDetails: {
    fromName: string;
    fromEmail: string;
    replyToEmail: string;
  };
  emailFormatting: {
    defaultFormat: string;
    encoding: string;
    characterSet: string;
  };
  isActive: boolean;
}

export interface ISendEmailDto {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  cc?: string | string[];
  bcc?: string | string[];
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private emailSettings: IEmailSettings | null = null;

  constructor(private readonly httpService: HttpService) {}

  /**
   * Helper function to extract error message
   */
  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    return String(error);
  }

  /**
   * Helper function to extract error code
   */
  private getErrorCode(error: unknown): string | undefined {
    if (error && typeof error === 'object' && 'code' in error) {
      return String(error.code);
    }
    return undefined;
  }

  /**
   * Helper function to extract error stack
   */
  private getErrorStack(error: unknown): string | undefined {
    if (error instanceof Error) {
      return error.stack;
    }
    return undefined;
  }

  /**
   * Fetch email settings from the API
   */
  async fetchSettings(): Promise<IEmailSettings> {
    try {
      const baseUrl =
        process.env.ADMIN_API_BASE_URL ||
        'https://admin-back.kodensolutions.com/api';
      if (!baseUrl) {
        throw new Error(
          'ADMIN_API_BASE_URL is not defined in environment variables'
        );
      }

      const url = `${baseUrl}/email-settings/public`;
      this.logger.log(`🔍 Fetching email settings from: ${url}`);

      const { data } = await firstValueFrom(
        this.httpService.get<IEmailSettings>(url, { timeout: 5000 })
      );

      this.logger.log(`✅ Email settings fetched successfully`);

      // ✅ Detailed logging of the received settings
      this.logger.log('📋 Received settings structure:');
      this.logger.log(`  - isActive: ${data?.isActive}`);
      this.logger.log(`  - Has smtpConfig: ${!!data?.smtpConfig}`);
      this.logger.log(`  - Has senderDetails: ${!!data?.senderDetails}`);
      this.logger.log(`  - Has emailFormatting: ${!!data?.emailFormatting}`);

      if (data?.smtpConfig) {
        this.logger.log('📧 SMTP Config:');
        this.logger.log(`  - server: ${data.smtpConfig.server}`);
        this.logger.log(`  - port: ${data.smtpConfig.port}`);
        this.logger.log(`  - security: ${data.smtpConfig.security}`);
        this.logger.log(`  - username: ${data.smtpConfig.username}`);
        this.logger.log(
          `  - password: ${data.smtpConfig.password ? '[SET]' : '[NOT SET]'}`
        );
      }

      if (data?.senderDetails) {
        this.logger.log('👤 Sender Details:');
        this.logger.log(`  - fromName: ${data.senderDetails.fromName}`);
        this.logger.log(`  - fromEmail: ${data.senderDetails.fromEmail}`);
        this.logger.log(`  - replyToEmail: ${data.senderDetails.replyToEmail}`);
      }

      if (data?.emailFormatting) {
        this.logger.log('🎨 Email Formatting:');
        this.logger.log(
          `  - defaultFormat: ${data.emailFormatting.defaultFormat}`
        );
        this.logger.log(`  - encoding: ${data.emailFormatting.encoding}`);
        this.logger.log(
          `  - characterSet: ${data.emailFormatting.characterSet}`
        );
      }

      // Log the full object structure (without sensitive data)
      const sanitizedData = {
        ...data,
        smtpConfig: data?.smtpConfig
          ? {
              ...data.smtpConfig,
              password: data.smtpConfig.password ? '[REDACTED]' : undefined,
            }
          : undefined,
      };
      this.logger.log(
        `📦 Full settings object: ${JSON.stringify(sanitizedData, null, 2)}`
      );

      return data;
    } catch (error) {
      this.logger.error(
        `Failed to fetch email settings: ${this.getErrorMessage(error)}`,
        this.getErrorStack(error)
      );
      throw new HttpException(
        `Failed to fetch email settings: ${this.getErrorMessage(error)}`,
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Initialize or refresh the email transporter
   */
  private async initializeTransporter(): Promise<nodemailer.Transporter> {
    try {
      // Load settings if not already loaded
      if (!this.emailSettings) {
        this.emailSettings = await this.fetchSettings();

        // After fetching, still null? -> stop early with clear error
        if (!this.emailSettings) {
          this.logger.error(
            '❌ Email settings are NOT configured in the database.'
          );
          throw new HttpException(
            'Email settings are missing — please configure SMTP settings.',
            HttpStatus.INTERNAL_SERVER_ERROR
          );
        }
      }

      const { smtpConfig } = this.emailSettings;

      // Validate smtpConfig existence
      if (
        !smtpConfig ||
        !smtpConfig.server ||
        !smtpConfig.username ||
        !smtpConfig.password
      ) {
        this.logger.error("❌ 'smtpConfig' is incomplete in email settings.");
        throw new HttpException(
          'SMTP configuration is incomplete',
          HttpStatus.INTERNAL_SERVER_ERROR
        );
      }

      this.logger.log('🔧 Building transporter configuration...');
      this.logger.log(`  Host: ${smtpConfig.server}`);
      this.logger.log(`  Port: ${smtpConfig.port}`);
      this.logger.log(`  Security: ${smtpConfig.security}`);
      this.logger.log(`  Username: ${smtpConfig.username}`);

      // Build the transport config - matching admin service approach
      const transportConfig: any = {
        host: smtpConfig.server,
        port: smtpConfig.port,
        secure: smtpConfig.security === 'SSL', // true for SSL (port 465), false for TLS/STARTTLS
        auth: {
          user: smtpConfig.username,
          pass: smtpConfig.password,
        },
      };

      this.logger.log(`  Secure mode: ${transportConfig.secure}`);

      // Create transporter
      this.transporter = nodemailer.createTransport(transportConfig);

      // Verify connection (like admin service does)
      this.logger.log('🔍 Verifying SMTP connection...');
      await this.transporter.verify();

      this.logger.log(
        '✅ Email transporter initialized and verified successfully'
      );
      return this.transporter;
    } catch (error) {
      const errorMsg = this.getErrorMessage(error);
      const errorCode = this.getErrorCode(error);

      this.logger.error('❌ Failed to initialize email transporter:', errorMsg);

      // Provide more detailed error messages
      let errorMessage = 'Failed to initialize email service';
      if (errorCode === 'EAUTH') {
        errorMessage =
          'SMTP authentication failed. Please check your credentials.';
      } else if (errorCode === 'ECONNECTION' || errorCode === 'ECONNREFUSED') {
        errorMessage =
          'Could not connect to SMTP server. Please check server address and port.';
      } else if (errorCode === 'ETIMEDOUT') {
        errorMessage =
          'Connection timed out. Please check network and firewall settings.';
      } else if (errorCode === 'ENOTFOUND') {
        errorMessage =
          'SMTP server not found. Please verify the server address.';
      } else if (errorCode === 'ESOCKET') {
        errorMessage =
          'Socket error. This may be due to SSL/TLS configuration issues.';
      }

      throw new HttpException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Send an email
   */
  async sendEmail(emailDto: ISendEmailDto): Promise<boolean> {
    try {
      // Ensure transporter is initialized
      if (!this.transporter || !this.emailSettings) {
        await this.initializeTransporter();
      }

      const { senderDetails } = this.emailSettings!;

      // Prepare email options
      const mailOptions = {
        from: `"${senderDetails.fromName}" <${senderDetails.fromEmail}>`,
        to: Array.isArray(emailDto.to) ? emailDto.to.join(', ') : emailDto.to,
        subject: emailDto.subject,
        html: emailDto.html,
        text: emailDto.text,
        replyTo: senderDetails.replyToEmail || senderDetails.fromEmail,
        ...(emailDto.cc && {
          cc: Array.isArray(emailDto.cc)
            ? emailDto.cc.join(', ')
            : emailDto.cc,
        }),
        ...(emailDto.bcc && {
          bcc: Array.isArray(emailDto.bcc)
            ? emailDto.bcc.join(', ')
            : emailDto.bcc,
        }),
      };

      // Send email
      const info = await this.transporter!.sendMail(mailOptions);

      this.logger.log(
        `Email sent successfully to ${emailDto.to}. Message ID: ${info.messageId}`
      );
      return true;
    } catch (error) {
      const errorMsg = this.getErrorMessage(error);
      const errorCode = this.getErrorCode(error);

      this.logger.error(`Failed to send email to ${emailDto.to}:`, errorMsg);

      // Try to reinitialize transporter on failure (in case settings changed)
      if (errorCode === 'EAUTH' || errorCode === 'ECONNECTION') {
        this.transporter = null;
        this.emailSettings = null;
      }

      return false;
    }
  }

  /**
   * Send welcome email to new member
   */
  async sendWelcomeEmail(
    email: string,
    password: string,
    firstName: string,
    memberId: string,
    userId: string,
    lastName?: string
  ): Promise<boolean> {
    try {
      const baseUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
      const loginUrl = `${baseUrl.replace(/\/+$/, '')}/member-password-reset/${memberId}?userId=${userId}&firstName=${encodeURIComponent(firstName)}${lastName ? `&lastName=${encodeURIComponent(lastName)}` : ''}`;
      const fullName = lastName ? `${firstName} ${lastName}` : firstName;

      const emailContent: ISendEmailDto = {
        to: email,
        subject: 'Welcome - Your Account Has Been Created',
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; }
                .content { padding: 20px; background-color: #f9f9f9; }
                .credentials { background-color: #fff; padding: 15px; border-left: 4px solid #4CAF50; margin: 20px 0; }
                .button { display: inline-block; padding: 12px 24px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
                .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>Welcome, ${fullName}</h1>
                </div>
                <div class="content">
                  <p>Your account has been successfully created.</p>
                  <div class="credentials">
                    <h3>Login Credentials:</h3>
                    <p><strong>Email:</strong> ${email}</p>
                    <p><strong>Password:</strong> ${password}</p>
                  </div>
                  <p style="text-align: center;">
                    <a href="${loginUrl}" class="button">Set Your New Password</a>
                  </p>
                  <p><strong>Important:</strong> Please change your password immediately after logging in.</p>
                  <p>If you have any questions, contact your administrator.</p>
                  <p>Best regards,<br>The Team</p>
                </div>
                <div class="footer">
                  <p>&copy; ${new Date().getFullYear()} All rights reserved.</p>
                </div>
              </div>
            </body>
          </html>
        `,
        text: `
Welcome ${fullName}!

Your account has been successfully created.

Login Credentials:
Email: ${email}
Password: ${password}

Set your new password: ${loginUrl}

Important: Please change your password immediately after logging in.

If you have any questions, contact your administrator.

Best regards,
The Team
        `.trim(),
      };

      return await this.sendEmail(emailContent);
    } catch (error) {
      this.logger.error(
        'Failed to send welcome email:',
        this.getErrorMessage(error)
      );
      return false;
    }
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(
    email: string,
    resetToken: string,
    firstName: string
  ): Promise<boolean> {
    try {
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;

      const emailContent: ISendEmailDto = {
        to: email,
        subject: 'Password Reset Request',
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #2196F3; color: white; padding: 20px; text-align: center; }
                .content { padding: 20px; background-color: #f9f9f9; }
                .button { display: inline-block; padding: 12px 24px; background-color: #2196F3; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
                .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>Hello ${firstName}</h1>
                </div>
                <div class="content">
                  <p>We received a request to reset your password.</p>
                  <p style="text-align: center;">
                    <a href="${resetUrl}" class="button">Reset Your Password</a>
                  </p>
                  <p><strong>Note:</strong> This link will expire in 1 hour.</p>
                  <p>If you didn't request this, please ignore this email.</p>
                  <p>Best regards,<br>The Team</p>
                </div>
                <div class="footer">
                  <p>&copy; ${new Date().getFullYear()} All rights reserved.</p>
                </div>
              </div>
            </body>
          </html>
        `,
        text: `
Hello ${firstName},

We received a request to reset your password.

Reset your password: ${resetUrl}

Note: This link will expire in 1 hour.

If you didn't request this, please ignore this email.

Best regards,
The Team
        `.trim(),
      };

      return await this.sendEmail(emailContent);
    } catch (error) {
      this.logger.error(
        'Failed to send password reset email:',
        this.getErrorMessage(error)
      );
      return false;
    }
  }

  /**
   * Send registration confirmation email to new user
   */
  async sendRegistrationEmail(
    email: string,
    firstName: string,
    lastName?: string
  ): Promise<boolean> {
    try {
      const baseUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
      const loginUrl = `${baseUrl.replace(/\/+$/, '')}/login`;
      const fullName = lastName ? `${firstName} ${lastName}` : firstName;

      const emailContent: ISendEmailDto = {
        to: email,
        subject: 'Welcome - Registration Successful',
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; }
                .content { padding: 20px; background-color: #f9f9f9; }
                .info { background-color: #fff; padding: 15px; border-left: 4px solid #4CAF50; margin: 20px 0; }
                .button { display: inline-block; padding: 12px 24px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
                .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>Welcome, ${fullName}!</h1>
                </div>
                <div class="content">
                  <p>Thank you for registering. Your account has been successfully created.</p>
                  <div class="info">
                    <h3>Your Account:</h3>
                    <p><strong>Email:</strong> ${email}</p>
                    <p><strong>Status:</strong> Active</p>
                  </div>
                  <p style="text-align: center;">
                    <a href="${loginUrl}" class="button">Login to Your Account</a>
                  </p>
                  <p>If you have any questions, contact our support team.</p>
                  <p>Best regards,<br>The Team</p>
                </div>
                <div class="footer">
                  <p>&copy; ${new Date().getFullYear()} All rights reserved.</p>
                </div>
              </div>
            </body>
          </html>
        `,
        text: `
Welcome ${fullName}!

Thank you for registering. Your account has been successfully created.

Your Account:
Email: ${email}
Status: Active

Login to your account: ${loginUrl}

If you have any questions, contact our support team.

Best regards,
The Team
        `.trim(),
      };

      return await this.sendEmail(emailContent);
    } catch (error) {
      this.logger.error(
        'Failed to send registration email:',
        this.getErrorMessage(error)
      );
      return false;
    }
  }
}