import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { Throttle } from '@nestjs/throttler';
import { DataSource } from 'typeorm';
import { Public } from '@/common/decorators/public.decorator';
import { ApiKeyGuard, type CiRequest } from '@/modules/ci/guards/api-key.guard';
import { Environment } from '@/modules/projects/entities/environment.entity';
import { Project } from '@/modules/projects/entities/project.entity';
import { ACTIVE_RUN_STATES } from '@/modules/runs/constants/run-state';
import { CiRunDto } from '@/modules/runs/dto/start-run.dto';
import type { Run } from '@/modules/runs/entities/run.entity';
import { RunsService } from '@/modules/runs/services/runs.service';

@ApiTags('ci')
@ApiBearerAuth()
@Public()
@UseGuards(ApiKeyGuard)
@Controller('ci/runs')
export class CiController {
  constructor(
    private readonly runs: RunsService,
    @InjectDataSource() private readonly db: DataSource,
  ) {}

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Start a run from a pipeline' })
  async start(@Req() request: CiRequest, @Body() input: CiRunDto) {
    const { organizationId, name } = request.apiKey;
    const environment = await this.db.getRepository(Environment).findOneBy({ id: input.environmentId });
    const owned = environment && (await this.db.getRepository(Project).existsBy({ id: environment.projectId, organizationId }));
    if (!owned) throw new NotFoundException('Environment not found');
    return summarize(await this.runs.enqueue(environment, { ...input, trigger: 'ci', createdBy: name }));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Poll until done is true; ok says whether the pipeline should pass' })
  async status(@Req() request: CiRequest, @Param('id', ParseUUIDPipe) id: string) {
    return summarize(await this.runs.forOrganization(id, request.apiKey.organizationId));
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
