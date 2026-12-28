import { Body, Controller, DefaultValuePipe, Get, HttpCode, Param, ParseIntPipe, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@/modules/auth/services/neon-jwt.verifier';
import { RunFileQueryDto } from '@/modules/reports/dto/run-file.dto';
import { ListResultsQueryDto } from '@/modules/runs/dto/list-results-query.dto';
import { SelectModulesDto } from '@/modules/runs/dto/select-modules.dto';
import { CompareQueryDto, ListRunsQueryDto, StartRunDto } from '@/modules/runs/dto/start-run.dto';
import { SubmitAuthDto } from '@/modules/runs/dto/submit-auth.dto';
import { RunsService } from '@/modules/runs/services/runs.service';

@ApiTags('runs')
@ApiBearerAuth()
@Controller()
export class RunsController {
  constructor(private readonly runs: RunsService) {}

  @Post('runs')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Queue a run; a worker picks it up' })
  start(@CurrentUser() user: AuthenticatedUser, @Body() input: StartRunDto) {
    return this.runs.start(user, input);
  }

  @Get('organizations/:id/runs')
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Query() query: ListRunsQueryDto) {
    return this.runs.list(user, id, query);
  }

  @Get('organizations/:id/overview')
  overview(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return this.runs.overview(user, id, Math.min(Math.max(days, 1), 365));
  }

  @Get('runs/:id')
  @ApiOperation({ summary: 'State, live progress and results per module' })
  detail(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.runs.detail(user, id);
  }

  @Get('runs/:id/results')
  results(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Query() query: ListResultsQueryDto) {
    return this.runs.results(user, id, query);
  }

  @Get('runs/:id/compare')
  @ApiOperation({ summary: 'What broke and what was fixed since another run' })
  compare(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Query() query: CompareQueryDto) {
    return this.runs.compare(user, id, query.with);
  }

  @Get('runs/:id/files')
  @ApiOperation({ summary: 'Get a 5-minute link to a run file' })
  file(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Query() query: RunFileQueryDto) {
    return this.runs.fileLink(user, id, query.path);
  }

  @Post('runs/:id/auth')
  @HttpCode(204)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Answer the sign-in pause ({ email, password }) or the code pause ({ otp })' })
  auth(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: SubmitAuthDto) {
    return this.runs.submitAuth(user, id, input);
  }

  @Post('runs/:id/modules')
  @HttpCode(204)
  modules(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: SelectModulesDto) {
    return this.runs.selectModules(user, id, input.modules);
  }

  @Post('runs/:id/cancel')
  @HttpCode(204)
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.runs.cancel(user, id);
  }
}
