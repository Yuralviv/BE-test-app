import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { UserRole } from '../../database/enums/user-role.enum';
import { verifyToken } from '../utils/jwt';
import { CrmAuthRequest } from './crm-auth.guard';

export type OptionalCrmAuthRequest = Request & {
  user?: CrmAuthRequest['user'];
};

/**
 * Portal calls send a CRM token and get history.
 * The handle calls the same path with no token and gets undelivered messages.
 * A present but invalid token is still rejected.
 */
@Injectable()
export class OptionalCrmAuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<OptionalCrmAuthRequest>();
    const token = this.extractBearerToken(request);

    if (!token) {
      request.user = undefined;
      return true;
    }

    const secret = this.getSecret();

    try {
      const payload = await verifyToken(token, secret, 'crm');

      if (
        payload.role !== UserRole.MANAGER &&
        payload.role !== UserRole.ADMIN
      ) {
        throw new ForbiddenException('CRM access is restricted to managers');
      }

      request.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };

      return true;
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }

      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private extractBearerToken(request: Request): string | undefined {
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return undefined;
    }

    return header.slice('Bearer '.length).trim() || undefined;
  }

  private getSecret(): Uint8Array {
    const secret = this.config.get<string>('jwt.secret');
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    return new TextEncoder().encode(secret);
  }
}
