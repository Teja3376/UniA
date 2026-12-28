import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '@/common/decorators/public.decorator';
import { ApiKeyGuard, type CiRequest } from '@/modules/ci/guards/api-key.guard';
import { CiService } from '@/modules/ci/services/ci.service';
import { CiRunDto } from '@/modules/runs/dto/start-run.dto';

@ApiTags('ci')
@ApiBearerAuth()
@Public()
@UseGuards(ApiKeyGuard)
@Controller('ci/runs')
export class CiController {
  constructor(private readonly ci: CiService) {}

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Start a run from a pipeline' })
  start(@Req() request: CiRequest, @Body() input: CiRunDto) {
    return this.ci.start(request.apiKey, input);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Poll until done is true; ok says whether the pipeline should pass' })
  status(@Req() request: CiRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.ci.status(request.apiKey, id);
  }
}
