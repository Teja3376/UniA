import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { AuthenticatedUser } from '@/modules/auth/services/neon-jwt.verifier';
import type { Role } from '@/modules/organizations/constants';
import { AccessService } from '@/modules/organizations/services/access.service';
import { actorOf } from '@/modules/organizations/services/organizations.service';
import type { CaseDto, SuiteDto, UpdateCaseDto, UpdateSuiteDto } from '@/modules/projects/dto/project.dto';
import { TestCase } from '@/modules/projects/entities/test-case.entity';
import { TestSuite } from '@/modules/projects/entities/test-suite.entity';

@Injectable()
export class SuitesService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly access: AccessService,
  ) {}

  async list(user: AuthenticatedUser, projectId: string) {
    await this.access.project(user.userId, projectId);
    return this.db.query(
      `SELECT s.id, s.name, s.description, s.kinds, s.modules, s.updated_at AS "updatedAt",
              (SELECT count(*)::int FROM test_cases c WHERE c.suite_id = s.id) AS cases,
              (SELECT json_build_object('id', r.id, 'state', r.state, 'passed', r.passed, 'failed', r.failed,
                 'skipped', r.skipped, 'createdAt', r.created_at)
               FROM runs r WHERE r.suite_id = s.id ORDER BY r.created_at DESC LIMIT 1) AS "lastRun"
       FROM test_suites s WHERE s.project_id = $1 ORDER BY s.name`,
      [projectId],
    );
  }

  async create(user: AuthenticatedUser, projectId: string, input: SuiteDto): Promise<TestSuite> {
    await this.access.project(user.userId, projectId, 'editor');
    return this.db.getRepository(TestSuite).save({ kinds: [], modules: [], ...input, projectId });
  }

  async detail(user: AuthenticatedUser, id: string) {
    const suite = await this.access.owned(TestSuite, user.userId, id);
    const cases = await this.db.getRepository(TestCase).find({ where: { suiteId: id }, order: { createdAt: 'ASC' } });
    return { ...suite, cases };
  }

  async update(user: AuthenticatedUser, id: string, input: UpdateSuiteDto): Promise<TestSuite> {
    const suite = await this.access.owned(TestSuite, user.userId, id, 'editor');
    return this.db.getRepository(TestSuite).save(Object.assign(suite, definedOnly(input)));
  }

  // Past runs keep their results; schedules for the suite go with it.
  async remove(user: AuthenticatedUser, id: string): Promise<void> {
    const suite = await this.access.owned(TestSuite, user.userId, id, 'editor');
    const project = await this.access.project(user.userId, suite.projectId);
    await this.db.getRepository(TestSuite).delete(id);
    await this.access.audit(project.organizationId, actorOf(user), 'suite.deleted', 'suite', id, suite.name);
  }

  async createCase(user: AuthenticatedUser, suiteId: string, input: CaseDto): Promise<TestCase> {
    await this.access.owned(TestSuite, user.userId, suiteId, 'editor');
    return this.db.getRepository(TestCase).save({ ...input, suiteId });
  }

  async updateCase(user: AuthenticatedUser, id: string, input: UpdateCaseDto): Promise<TestCase> {
    const testCase = await this.findCase(user, id, 'editor');
    return this.db.getRepository(TestCase).save(Object.assign(testCase, definedOnly(input)));
  }

  async removeCase(user: AuthenticatedUser, id: string): Promise<void> {
    await this.findCase(user, id, 'editor');
    await this.db.getRepository(TestCase).delete(id);
  }

  private async findCase(user: AuthenticatedUser, id: string, min: Role): Promise<TestCase> {
    const testCase = await this.db.getRepository(TestCase).findOneBy({ id });
    if (!testCase) throw new NotFoundException('Test case not found');
    await this.access.owned(TestSuite, user.userId, testCase.suiteId, min).catch((error: unknown) => {
      throw error instanceof NotFoundException ? new NotFoundException('Test case not found') : error;
    });
    return testCase;
  }
}

function definedOnly<T extends object>(input: T): Partial<T> {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)) as Partial<T>;
}
