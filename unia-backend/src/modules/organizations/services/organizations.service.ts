import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, IsNull, MoreThan } from 'typeorm';
import type { AuthenticatedUser } from '@/modules/auth/services/neon-jwt.verifier';
import type { Role } from '@/modules/organizations/constants';
import { ApiKey } from '@/modules/organizations/entities/api-key.entity';
import { AuditEvent } from '@/modules/organizations/entities/audit-event.entity';
import { Invitation } from '@/modules/organizations/entities/invitation.entity';
import { Member } from '@/modules/organizations/entities/member.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { AccessService } from '@/modules/organizations/services/access.service';

const INVITE_DAYS = 7;

export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');
export const actorOf = (user: AuthenticatedUser): string => user.email ?? user.userId;

export interface MyWorkspace {
  id: string;
  name: string;
  role: Role;
}

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly access: AccessService,
  ) {}

  // Creates a personal workspace on first use. The lock stops two first requests making two.
  async mine(user: AuthenticatedUser): Promise<MyWorkspace[]> {
    const load = (): Promise<MyWorkspace[]> =>
      this.db.query(
        `SELECT o.id, o.name, m.role FROM organization_members m JOIN organizations o ON o.id = m.organization_id
         WHERE m.user_id = $1 ORDER BY m.created_at`,
        [user.userId],
      );
    const existing = await load();
    if (existing.length > 0) return existing;
    await this.db.transaction(async (tx) => {
      await tx.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [user.userId]);
      if (await tx.existsBy(Member, { userId: user.userId })) return;
      const org = await tx.save(tx.create(Organization, { name: 'My workspace' }));
      await tx.insert(Member, { organizationId: org.id, userId: user.userId, email: user.email, role: 'owner' });
    });
    return load();
  }

  async create(user: AuthenticatedUser, name: string): Promise<MyWorkspace> {
    return this.db.transaction(async (tx) => {
      const org = await tx.save(tx.create(Organization, { name }));
      await tx.insert(Member, { organizationId: org.id, userId: user.userId, email: user.email, role: 'owner' });
      return { id: org.id, name, role: 'owner' as const };
    });
  }

  async rename(user: AuthenticatedUser, id: string, name: string): Promise<void> {
    await this.access.organization(user.userId, id, 'admin');
    await this.db.getRepository(Organization).update(id, { name });
    await this.access.audit(id, actorOf(user), 'workspace.renamed', 'organization', id, name);
  }

  async members(user: AuthenticatedUser, id: string): Promise<Member[]> {
    await this.access.organization(user.userId, id);
    return this.db.getRepository(Member).find({ where: { organizationId: id }, order: { createdAt: 'ASC' } });
  }

  async changeRole(user: AuthenticatedUser, id: string, userId: string, role: Role): Promise<void> {
    await this.access.organization(user.userId, id, 'owner');
    await this.changeMember(id, userId, role);
    await this.access.audit(id, actorOf(user), 'member.role_changed', 'member', userId, role);
  }

  async removeMember(user: AuthenticatedUser, id: string, userId: string): Promise<void> {
    // Anyone may leave; removing someone else needs an owner.
    await this.access.organization(user.userId, id, userId === user.userId ? 'viewer' : 'owner');
    await this.changeMember(id, userId, null);
    await this.access.audit(id, actorOf(user), 'member.removed', 'member', userId);
  }

  private async changeMember(organizationId: string, userId: string, role: Role | null): Promise<void> {
    await this.db.transaction(async (tx) => {
      const owners = await tx.find(Member, { where: { organizationId, role: 'owner' }, lock: { mode: 'pessimistic_write' } });
      if (role !== 'owner' && owners.length === 1 && owners[0].userId === userId) {
        throw new BadRequestException('A workspace needs at least one owner');
      }
      const result = role
        ? await tx.update(Member, { organizationId, userId }, { role })
        : await tx.delete(Member, { organizationId, userId });
      if (!result.affected) throw new NotFoundException('Member not found');
    });
  }

  async invite(user: AuthenticatedUser, id: string, role: Role): Promise<{ token: string; expiresAt: Date }> {
    const me = await this.access.organization(user.userId, id, 'admin');
    if (role === 'admin' && me.role !== 'owner') throw new ForbiddenException('Only an owner can invite an admin');
    const token = randomBytes(24).toString('base64url');
    const expiresAt = new Date(Date.now() + INVITE_DAYS * 86_400_000);
    await this.db
      .getRepository(Invitation)
      .insert({ organizationId: id, role, tokenHash: hashToken(token), createdBy: user.userId, expiresAt });
    await this.access.audit(id, actorOf(user), 'member.invited', 'invitation', null, role);
    return { token, expiresAt };
  }

  async acceptInvitation(user: AuthenticatedUser, token: string): Promise<MyWorkspace> {
    const { organizationId, role } = await this.db.transaction(async (tx) => {
      const invitation = await tx.findOne(Invitation, {
        where: { tokenHash: hashToken(token), acceptedAt: IsNull(), expiresAt: MoreThan(new Date()) },
        lock: { mode: 'pessimistic_write' },
      });
      if (!invitation) throw new NotFoundException('This invitation was already used or has expired');
      const { organizationId } = invitation;
      const existing = await tx.findOneBy(Member, { organizationId, userId: user.userId });
      if (existing) return existing;
      await tx.insert(Member, { organizationId, userId: user.userId, email: user.email, role: invitation.role });
      await tx.update(Invitation, invitation.id, { acceptedAt: new Date() });
      return { organizationId, role: invitation.role };
    });
    await this.access.audit(organizationId, actorOf(user), 'member.joined', 'member', user.userId, role);
    const org = await this.db.getRepository(Organization).findOneByOrFail({ id: organizationId });
    return { id: org.id, name: org.name, role };
  }

  async apiKeys(user: AuthenticatedUser, id: string): Promise<ApiKey[]> {
    await this.access.organization(user.userId, id, 'admin');
    return this.db.getRepository(ApiKey).find({ where: { organizationId: id }, order: { createdAt: 'DESC' } });
  }

  // The full key is returned once and never stored.
  async createApiKey(user: AuthenticatedUser, id: string, name: string): Promise<{ key: string }> {
    await this.access.organization(user.userId, id, 'admin');
    const key = `unia_${randomBytes(24).toString('base64url')}`;
    await this.db
      .getRepository(ApiKey)
      .insert({ organizationId: id, name, prefix: key.slice(0, 10), keyHash: hashToken(key), createdBy: user.userId });
    await this.access.audit(id, actorOf(user), 'api_key.created', 'api_key', null, name);
    return { key };
  }

  async revokeApiKey(user: AuthenticatedUser, id: string, keyId: string): Promise<void> {
    await this.access.organization(user.userId, id, 'admin');
    const result = await this.db
      .getRepository(ApiKey)
      .update({ id: keyId, organizationId: id, revokedAt: IsNull() }, { revokedAt: new Date() });
    if (!result.affected) throw new NotFoundException('API key not found');
    await this.access.audit(id, actorOf(user), 'api_key.revoked', 'api_key', keyId);
  }

  async auditLog(user: AuthenticatedUser, id: string): Promise<AuditEvent[]> {
    await this.access.organization(user.userId, id, 'admin');
    return this.db
      .getRepository(AuditEvent)
      .find({ where: { organizationId: id }, order: { createdAt: 'DESC' }, take: 200 });
  }
}
