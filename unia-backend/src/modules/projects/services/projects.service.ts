import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, type EntityManager } from 'typeorm';
import { SecretBox } from '@/infra/crypto/secret-box.service';
import { TargetPolicy } from '@/infra/network/target-policy.service';
import type { AuthenticatedUser } from '@/modules/auth/services/neon-jwt.verifier';
import { AccessService } from '@/modules/organizations/services/access.service';
import { actorOf } from '@/modules/organizations/services/organizations.service';
import type {
  CreateEnvironmentDto, CreateProjectDto, SaveLoginDto, UpdateEnvironmentDto, UpdatePageDto, UpdateProjectDto,
} from '@/modules/projects/dto/project.dto';
import { Environment } from '@/modules/projects/entities/environment.entity';
import { PageEntry } from '@/modules/projects/entities/page.entity';
import { Project } from '@/modules/projects/entities/project.entity';

const PRODUCTION_RULE = 'Production environments always use safe inspection';
export const loginContext = (environmentId: string): string => `login:${environmentId}`;

@Injectable()
export class ProjectsService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly access: AccessService,
    private readonly targets: TargetPolicy,
    private readonly secrets: SecretBox,
  ) {}

  async list(user: AuthenticatedUser, organizationId: string, archived: boolean) {
    await this.access.organization(user.userId, organizationId);
    return this.db.query(
      `SELECT p.id, p.name, p.description, p.archived_at AS "archivedAt", p.created_at AS "createdAt",
              (SELECT coalesce(json_agg(json_build_object('id', e.id, 'name', e.name, 'type', e.type, 'baseUrl', e.base_url)
                 ORDER BY e.created_at), '[]') FROM environments e WHERE e.project_id = p.id) AS environments,
              CASE WHEN r.id IS NULL THEN NULL ELSE json_build_object('id', r.id, 'state', r.state, 'passed', r.passed,
                'failed', r.failed, 'skipped', r.skipped, 'createdAt', r.created_at) END AS "lastRun"
       FROM projects p
       LEFT JOIN LATERAL (SELECT * FROM runs WHERE project_id = p.id ORDER BY created_at DESC LIMIT 1) r ON true
       WHERE p.organization_id = $1 AND (p.archived_at IS NOT NULL) = $2
       ORDER BY r.created_at DESC NULLS LAST, p.created_at DESC`,
      [organizationId, archived],
    );
  }

  async create(user: AuthenticatedUser, organizationId: string, input: CreateProjectDto) {
    await this.access.organization(user.userId, organizationId, 'editor');
    const baseUrl = await this.checkEnvironment(input.environment);
    const created = await this.db.transaction(async (tx) => {
      const project = await tx.save(
        tx.create(Project, { organizationId, name: input.name, description: input.description ?? '' }),
      );
      const environment = await this.insertEnvironment(tx, user, project.id, input.environment, baseUrl);
      return { ...project, environments: [environment] };
    });
    await this.access.audit(organizationId, actorOf(user), 'project.created', 'project', created.id, `${input.name}, authorized ${baseUrl}`);
    return created;
  }

  async detail(user: AuthenticatedUser, id: string) {
    const project = await this.access.project(user.userId, id);
    const { role } = await this.access.organization(user.userId, project.organizationId);
    return { ...project, role, environments: await this.environments(id) };
  }

  async update(user: AuthenticatedUser, id: string, input: UpdateProjectDto): Promise<void> {
    const project = await this.access.project(user.userId, id, input.archived === undefined ? 'editor' : 'admin');
    if (input.name !== undefined) project.name = input.name;
    if (input.description !== undefined) project.description = input.description;
    if (input.archived !== undefined) project.archivedAt = input.archived ? new Date() : null;
    await this.db.getRepository(Project).save(project);
    if (input.archived !== undefined) {
      await this.access.audit(project.organizationId, actorOf(user), input.archived ? 'project.archived' : 'project.restored', 'project', id, project.name);
    }
  }

  // --- environments ---------------------------------------------------------

  private environments(projectId: string) {
    return this.db.query(
      `SELECT id, project_id AS "projectId", name, type, base_url AS "baseUrl", safety, excluded_paths AS "excludedPaths",
              max_pages AS "maxPages", max_depth AS "maxDepth", login_encrypted IS NOT NULL AS "hasLogin",
              authorized_by AS "authorizedBy", authorized_at AS "authorizedAt", created_at AS "createdAt"
       FROM environments WHERE project_id = $1 ORDER BY created_at`,
      [projectId],
    );
  }

  async createEnvironment(user: AuthenticatedUser, projectId: string, input: CreateEnvironmentDto) {
    const project = await this.access.project(user.userId, projectId, 'editor');
    const baseUrl = await this.checkEnvironment(input);
    const environment = await this.insertEnvironment(this.db.manager, user, projectId, input, baseUrl);
    await this.access.audit(project.organizationId, actorOf(user), 'environment.created', 'environment', environment.id, `${input.name}, authorized ${baseUrl}`);
    return environment;
  }

  async updateEnvironment(user: AuthenticatedUser, id: string, input: UpdateEnvironmentDto): Promise<void> {
    const environment = await this.access.owned(Environment, user.userId, id, 'editor');
    if (environment.type === 'production' && input.safety === 'interactive') throw new BadRequestException(PRODUCTION_RULE);
    const project = await this.access.project(user.userId, environment.projectId, 'editor');
    const changes = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));
    if (Object.keys(changes).length === 0) return;
    await this.db.getRepository(Environment).update(id, changes).catch(nameTaken);
    if (input.safety && input.safety !== environment.safety) {
      await this.access.audit(project.organizationId, actorOf(user), 'environment.safety_changed', 'environment', id, input.safety);
    }
  }

  async deleteEnvironment(user: AuthenticatedUser, id: string): Promise<void> {
    const environment = await this.access.owned(Environment, user.userId, id, 'admin');
    const project = await this.access.project(user.userId, environment.projectId, 'admin');
    const [{ count }] = await this.db.query(`SELECT count(*)::int AS count FROM runs WHERE environment_id = $1`, [id]);
    if (count > 0) throw new ConflictException('This environment has run history, so it cannot be deleted. Archive the project instead.');
    await this.db.getRepository(Environment).delete(id);
    await this.access.audit(project.organizationId, actorOf(user), 'environment.deleted', 'environment', id, environment.name);
  }

  async saveLogin(user: AuthenticatedUser, id: string, login: SaveLoginDto | null): Promise<void> {
    const environment = await this.access.owned(Environment, user.userId, id, 'editor');
    const project = await this.access.project(user.userId, environment.projectId, 'editor');
    const loginEncrypted = login ? this.secrets.seal({ email: login.email, password: login.password }, loginContext(id)) : null;
    await this.db.getRepository(Environment).update(id, { loginEncrypted });
    await this.access.audit(project.organizationId, actorOf(user), login ? 'login.saved' : 'login.removed', 'environment', id, environment.name);
  }

  private async checkEnvironment(input: CreateEnvironmentDto): Promise<string> {
    if (input.type === 'production' && input.safety === 'interactive') throw new BadRequestException(PRODUCTION_RULE);
    const url = await this.targets.assertUrl(input.baseUrl);
    url.hash = '';
    return url.href;
  }

  private async insertEnvironment(tx: EntityManager, user: AuthenticatedUser, projectId: string, input: CreateEnvironmentDto, baseUrl: string) {
    const { authorized: _authorized, ...fields } = input;
    const saved = await tx
      .save(tx.create(Environment, { ...fields, projectId, baseUrl, authorizedBy: actorOf(user), authorizedAt: new Date() }))
      .catch(nameTaken);
    return { ...saved, loginEncrypted: undefined, hasLogin: false };
  }

  // --- application map ------------------------------------------------------

  async pages(user: AuthenticatedUser, environmentId: string): Promise<PageEntry[]> {
    await this.access.owned(Environment, user.userId, environmentId);
    return this.db.getRepository(PageEntry).find({ where: { environmentId }, order: { module: 'ASC', path: 'ASC' } });
  }

  async updatePage(user: AuthenticatedUser, id: string, input: UpdatePageDto): Promise<PageEntry> {
    const repository = this.db.getRepository(PageEntry);
    const page = await repository.findOneBy({ id });
    if (!page) throw new NotFoundException('Page not found');
    await this.access.owned(Environment, user.userId, page.environmentId, 'editor').catch((error: unknown) => {
      throw error instanceof NotFoundException ? new NotFoundException('Page not found') : error;
    });
    if (input.excluded !== undefined) page.excluded = input.excluded;
    if (input.module !== undefined) {
      page.module = input.module;
      page.moduleLocked = true;
    }
    return repository.save(page);
  }
}

function nameTaken(error: unknown): never {
  if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505') {
    throw new ConflictException('This project already has an environment with that name');
  }
  throw error;
}
