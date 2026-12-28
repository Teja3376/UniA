import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { IS_PUBLIC } from '@/common/decorators/public.decorator';
import { NeonJwtVerifier, type AuthenticatedUser } from '@/modules/auth/services/neon-jwt.verifier';

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };

// Global: every API route needs `Authorization: Bearer <Neon Auth JWT>`.
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly verifier: NeonJwtVerifier,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.get<boolean>(IS_PUBLIC, context.getClass())) return true;
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) throw new UnauthorizedException('Sign in to use UniA');
    try {
      request.user = await this.verifier.verify(token);
      return true;
    } catch {
      throw new UnauthorizedException('Your session expired. Sign in again.');
    }
  }
}
