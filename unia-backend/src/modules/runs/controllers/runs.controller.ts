import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorDto } from '@/common/dto/api-error.dto';
import { ListResultsQueryDto } from '@/modules/runs/dto/list-results-query.dto';
import { RunStatusDto, type RunStatus } from '@/modules/runs/dto/run-status.dto';
import { ResultPageDto, RunSummaryDto, type ResultPage, type RunSummary } from '@/modules/runs/dto/run-summary.dto';
import { SelectModulesDto } from '@/modules/runs/dto/select-modules.dto';
import { StartRunDto } from '@/modules/runs/dto/start-run.dto';
import { SubmitAuthDto } from '@/modules/runs/dto/submit-auth.dto';
import { RunsService } from '@/modules/runs/services/runs.service';

// "current" routes are declared before ":id" so they are matched first.
@ApiTags('runs')
@ApiBearerAuth()
@Controller('runs')
export class RunsController {
  constructor(private readonly runsService: RunsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Start a run; returns at once, the crawl continues in the background' })
  @ApiCreatedResponse({ type: RunStatusDto })
  @ApiConflictResponse({ description: 'A run is already in progress', type: ApiErrorDto })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  start(@Body() input: StartRunDto): Promise<RunStatus> {
    return this.runsService.start(input);
  }

  @Get('current')
  @ApiOperation({ summary: 'Live status of the current (or last) run' })
  @ApiOkResponse({ type: RunStatusDto })
  current(): RunStatus {
    return this.runsService.status();
  }

  @Post('current/auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Answer the sign-in pause ({ email, password }) or the code pause ({ otp })' })
  @ApiOkResponse({ type: RunStatusDto })
  @ApiConflictResponse({ description: 'The run is not waiting for this', type: ApiErrorDto })
  auth(@Body() input: SubmitAuthDto): RunStatus {
    return this.runsService.submitAuth(input);
  }

  @Post('current/modules')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Pick which discovered modules to test' })
  @ApiOkResponse({ type: RunStatusDto })
  @ApiConflictResponse({ description: 'The run is not waiting for a module choice', type: ApiErrorDto })
  modules(@Body() input: SelectModulesDto): Promise<RunStatus> {
    return this.runsService.selectModules(input);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Summary of a run with pass/fail/skip per module' })
  @ApiOkResponse({ type: RunSummaryDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  summary(@Param('id', ParseUUIDPipe) id: string): Promise<RunSummary> {
    return this.runsService.summary(id);
  }

  @Get(':id/results')
  @ApiOperation({ summary: 'Check results of a run, filtered and paginated' })
  @ApiOkResponse({ type: ResultPageDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  results(@Param('id', ParseUUIDPipe) id: string, @Query() query: ListResultsQueryDto): Promise<ResultPage> {
    return this.runsService.results(id, query);
  }
}
