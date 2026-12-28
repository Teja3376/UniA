import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityTarget, type ObjectLiteral } from 'typeorm';
import { ROLES, type Role } from '@/modules/organizations/constants';
import { AuditEvent } from '@/modules/organizations/entities/audit-event.entity';
import { Member } from '@/modules/organizations/entities/member.entity';
import { Project } from '@/modules/projects/entities/project.entity';

// The one place that decides who may touch what. Not a member -> 404 (existence is not revealed);
// a member whose role is too low -> 403.
@Injectable()
export class AccessService {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async organization(userId: string, organizationId: string, min: Role = 'viewer'): Promise<Member> {
    const member = await this.db.getRepository(Member).findOneBy({ organizationId, userId });
    if (!member) throw new NotFoundException('Workspace not found');
    if (ROLES.indexOf(member.role) < ROLES.indexOf(min)) {
      throw new ForbiddenException(`This needs the ${min} role`);
    }
    return member;
  }

  async project(userId: string, projectId: string, min: Role = 'viewer'): Promise<Project> {
    const project = await this.db.getRepository(Project).findOneBy({ id: projectId });
    if (!project) throw new NotFoundException('Project not found');
    await this.organization(userId, project.organizationId, min).catch((error: unknown) => {
      throw error instanceof NotFoundException ? new NotFoundException('Project not found') : error;
    });
    return project;
  }

  // Loads anything that has a projectId and checks access through its project.
  async owned<T extends ObjectLiteral & { projectId: string }>(
    entity: EntityTarget<T>,
    userId: string,
    id: string,
    min: Role = 'viewer',
  ): Promise<T> {
    const label = this.db.getMetadata(entity).name;
    const row = await this.db.getRepository(entity).findOne({ where: { id } as never });
    if (!row) throw new NotFoundException(`${label} not found`);
    await this.project(userId, row.projectId, min).catch((error: unknown) => {
      throw error instanceof NotFoundException ? new NotFoundException(`${label} not found`) : error;
    });
    return row;
  }

  async audit(
    organizationId: string,
    actor: string,
    action: string,
    resourceType: string,
    resourceId: string | null = null,
    detail: string | null = null,
  ): Promise<void> {
    await this.db.getRepository(AuditEvent).insert({ organizationId, actor, action, resourceType, resourceId, detail });
  }
}
