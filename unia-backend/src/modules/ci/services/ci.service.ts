import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ACTIVE_RUN_STATES } from '@/common/constants/run-state';
import type { ApiKey } from '@/modules/organizations/entities/api-key.entity';
import { Environment } from '@/modules/projects/entities/environment.entity';
import { Project } from '@/modules/projects/entities/project.entity';
import type { CiRunDto } from '@/modules/runs/dto/start-run.dto';
import type { Run } from '@/modules/runs/entities/run.entity';
import { RunsService } from '@/modules/runs/services/runs.service';

// Starts and reads runs for a pipeline. An API key reaches its own workspace only.
@Injectable()
export class CiService {
  constructor(
    private readonly runs: RunsService,
    @InjectDataSource() private readonly db: DataSource,
  ) {}

  async start({ organizationId, name }: ApiKey, input: CiRunDto) {
    const environment = await this.db.getRepository(Environment).findOneBy({ id: input.environmentId });
    const owned = environment && (await this.db.getRepository(Project).existsBy({ id: environment.projectId, organizationId }));
    if (!owned) throw new NotFoundException('Environment not found');
    return summarize(await this.runs.enqueue(environment, { ...input, trigger: 'ci', createdBy: name }));
  }

  async status({ organizationId }: ApiKey, id: string) {
    return summarize(await this.runs.forOrganization(id, organizationId));
  }
}

function summarize(run: Run) {
  return {
    id: run.id,
    state: run.state,
    done: !ACTIVE_RUN_STATES.includes(run.state),
    ok: run.state === 'finished' && run.failed === 0,
    passed: run.passed,
    failed: run.failed,
    skipped: run.skipped,
    error: run.error,
  };
}
