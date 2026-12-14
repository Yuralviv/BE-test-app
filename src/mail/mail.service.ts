import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { UserRole } from '../database/enums/user-role.enum';

export interface CrmInviteMail {
  to: string;
  password: string;
  role: UserRole.ADMIN | UserRole.MANAGER;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly config: ConfigService) {}

  async sendCrmInvite(invite: CrmInviteMail): Promise<void> {
    const transporter = this.getTransporter();
    const from = this.config.get<string>('mail.from');
    const roleLabel = invite.role === UserRole.ADMIN ? 'Admin' : 'Manager';

    try {
      await transporter.sendMail({
        from,
        to: invite.to,
        subject: 'Your Motocaddy CRM account',
        text: [
          'An administrator created a Motocaddy CRM account for you.',
          '',
          `Email: ${invite.to}`,
          `Password: ${invite.password}`,
          `Role: ${roleLabel}`,
          '',
          'Sign in with these credentials. You can change the password after login.',
        ].join('\n'),
        html: this.renderInviteHtml(invite.to, invite.password, roleLabel),
      });
    } catch (error) {
      this.logger.error(
        `Failed to send CRM invite to ${invite.to}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new ServiceUnavailableException(
        'Could not send the invite email. The account was not created.',
      );
    }
  }

  private getTransporter(): nodemailer.Transporter {
    if (this.transporter) {
      return this.transporter;
    }

    const user = this.config.get<string>('mail.user');
    const pass = this.config.get<string>('mail.password');

    if (!user || !pass) {
      throw new ServiceUnavailableException(
        'Mail is not configured. Set SMTP_USER to the Gmail address that sends invites.',
      );
    }

    const port = Number(this.config.get<string>('mail.port') || 587);

    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('mail.host') || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    return this.transporter;
  }

  private renderInviteHtml(
    email: string,
    password: string,
    roleLabel: string,
  ): string {
    return [
      '<p>An administrator created a Motocaddy CRM account for you.</p>',
      '<p>',
      `<strong>Email:</strong> ${escapeHtml(email)}<br>`,
      `<strong>Password:</strong> ${escapeHtml(password)}<br>`,
      `<strong>Role:</strong> ${escapeHtml(roleLabel)}`,
      '</p>',
      '<p>Sign in with these credentials. You can change the password after login.</p>',
    ].join('');
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
