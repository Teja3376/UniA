import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { Request } from 'express';
import { DataSource, IsNull } from 'typeorm';
import { ApiKey } from '@/modules/organizations/entities/api-key.entity';
import { hashToken } from '@/modules/organizations/services/organizations.service';

export type CiRequest = Request & { apiKey: ApiKey };

// `Authorization: Bearer unia_...`. API keys work on the CI routes only.
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CiRequest>();
    const token = /^Bearer (unia_[\w-]+)$/.exec(request.headers.authorization ?? '')?.[1];
    const keys = this.db.getRepository(ApiKey);
    const key = token && (await keys.findOneBy({ keyHash: hashToken(token), revokedAt: IsNull() }));
    if (!key) throw new UnauthorizedException('Send a valid UniA API key');
    await keys.update(key.id, { lastUsedAt: new Date() });
    request.apiKey = key;
    return true;
  }
}
