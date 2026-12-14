import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '../database/enums/user-role.enum';

export interface CrmInviteMail {
  to: string;
  password: string;
  role: UserRole.ADMIN | UserRole.MANAGER;
}

const RESEND_EMAILS_URL = 'https://api.resend.com/emails';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendCrmInvite(invite: CrmInviteMail): Promise<void> {
    const apiKey = this.config.get<string>('mail.apiKey');
    const from =
      this.config.get<string>('mail.from') ||
      'Motocaddy CRM <onboarding@resend.dev>';

    if (!apiKey) {
      throw new ServiceUnavailableException(
        'Mail is not configured. Set RESEND_API_KEY.',
      );
    }

    const roleLabel = invite.role === UserRole.ADMIN ? 'Admin' : 'Manager';
    const text = [
      'An administrator created a Motocaddy CRM account for you.',
      '',
      `Email: ${invite.to}`,
      `Password: ${invite.password}`,
      `Role: ${roleLabel}`,
      '',
      'Sign in with these credentials. You can change the password after login.',
    ].join('\n');

    let response: Response;
    try {
      response = await fetch(RESEND_EMAILS_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [invite.to],
          subject: 'Your Motocaddy CRM account',
          text,
          html: this.renderInviteHtml(invite.to, invite.password, roleLabel),
        }),
      });
    } catch (error) {
      this.logger.error(
        `Failed to reach Resend for ${invite.to}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new ServiceUnavailableException(
        'Could not send the invite email. The account was not created.',
      );
    }

    if (!response.ok) {
      const message = await this.readErrorMessage(response);
      this.logger.error(
        `Resend rejected the CRM invite to ${invite.to}: ${message}`,
      );
      throw new ServiceUnavailableException(
        `Could not send the invite email. ${message}`,
      );
    }
  }

  private async readErrorMessage(response: Response): Promise<string> {
    try {
      const body = (await response.json()) as { message?: unknown };
      if (typeof body.message === 'string' && body.message.trim()) {
        return body.message.trim();
      }
    } catch {
      // Resend sometimes returns an empty or non-JSON body.
    }
    return `Resend responded with status ${response.status}.`;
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
