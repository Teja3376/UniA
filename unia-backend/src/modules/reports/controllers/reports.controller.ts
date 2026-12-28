import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorDto } from '@/common/dto/api-error.dto';
import { StorageService } from '@/infra/storage/storage.service';
import { RunFileLinkDto, RunFileQueryDto, type RunFileLink } from '@/modules/reports/dto/run-file.dto';
import { runStorageKey } from '@/modules/reports/services/reports.service';

// Hands out short-lived links to the files a finished run uploaded to Neon storage.
@ApiTags('reports')
@ApiBearerAuth()
@Controller('runs/:id/files')
export class ReportsController {
  constructor(private readonly storage: StorageService) {}

  @Get()
  @ApiOperation({ summary: 'Get a 5-minute link to a run file (workbook, summary, results or a screenshot)' })
  @ApiOkResponse({ type: RunFileLinkDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  async link(@Param('id', ParseUUIDPipe) id: string, @Query() query: RunFileQueryDto): Promise<RunFileLink> {
    const key = runStorageKey(id, query.path);
    if (!(await this.storage.exists(key))) throw new NotFoundException('File not found. Is the run finished?');
    const downloadName = query.path === 'failures.xlsx' ? `unia-failures-${id.slice(0, 8)}.xlsx` : undefined;
    return { url: await this.storage.signedUrl(key, downloadName) };
  }
}
