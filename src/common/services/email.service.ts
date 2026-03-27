import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { SentMessageInfo } from 'nodemailer';

type EmailConfig = {
  host: string;
  port: number;
  username: string;
  password: string;
  fromName: string;
  fromAddress: string;
  encryption?: 'ssl' | 'tls' | 'none';
  // optional
  dkimDomain?: string;
  dkimSelector?: string;
  dkimPrivateKey?: string;
  allowSelfSigned?: boolean; // for dev only
};

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter<SentMessageInfo>;

  constructor(private readonly config: ConfigService) {
    const email = this.config.get<EmailConfig>('email', { infer: true });

    const useSecure = email.encryption === 'ssl' || email.port === 465;

    this.transporter = nodemailer.createTransport({
      pool: true,
      host: email.host,
      port: email.port,
      secure: useSecure,
      auth: { user: email.username, pass: email.password },
      tls: {
        // keep strict by default; allow opt-out for dev/staging
        rejectUnauthorized: email.allowSelfSigned ? false : true,
      },
      dkim:
        email.dkimDomain && email.dkimSelector && email.dkimPrivateKey
          ? {
              domainName: email.dkimDomain,
              keySelector: email.dkimSelector,
              privateKey: email.dkimPrivateKey,
            }
          : undefined,
    } as nodemailer.TransportOptions);
  }

  private toText(html: string) {
    // ultra-simple fallback; replace common tags with spacing
    return html
      .replace(/<\/(h\d|p|div|li)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  async send(opts: {
    to: string | string[];
    subject: string;
    html: string;
    text?: string;
    replyTo?: string;
    headers?: Record<string, string>;
  }): Promise<{
    success: boolean;
    messageId?: string;
    response?: string;
    previewUrl?: string;
  }> {
    const email = this.config.get<EmailConfig>('email', { infer: true });

    try {
      const info = await this.transporter.sendMail({
        from: `"${email.fromName}" <${email.fromAddress}>`,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text ?? this.toText(opts.html),
        replyTo: opts.replyTo,
        headers: opts.headers,
      });

      // Ethereal preview (only if using ethereal SMTP in dev)
      const previewUrl =
        (nodemailer as any).getTestMessageUrl?.(info) ?? undefined;

      return {
        success: true,
        messageId: info.messageId,
        response: info.response,
        previewUrl,
      };
    } catch (error: any) {
      this.logger.error('Email sending failed', error?.stack || error);
      return {
        success: false,
        response: error?.message ?? 'Unknown email error',
      };
    }
  }

  // --- Specialized helpers ---------------------------------------------------

  async sendOtpEmail(to: string, html: string) {
    return this.send({
      to,
      subject: 'Your OTP Code',
      html,
      headers: { 'X-Template': 'otp' },
    });
  }

  async sendCredentialsEmail(to: string, html: string) {
    return this.send({
      to,
      subject: 'Your Expense6 Corporate Access',
      html,
      headers: { 'X-Template': 'otp' },
    });
  }

  /**
   * Send the “invitation / accept invoices” email that matches your design.
   * Pass the already-rendered HTML (from accountVerificationEmailTemplate)
   */
  async sendAccountVerificationEmail(to: string, html: string) {
    return this.send({
      to,
      subject: 'Verify your account',
      html,
      headers: { 'X-Template': 'account_verification' },
    });
  }
}
