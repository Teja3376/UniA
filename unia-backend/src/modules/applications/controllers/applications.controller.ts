import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorDto } from '@/common/dto/api-error.dto';
import {
  ApplicationDetailDto,
  type ApplicationDetail,
} from '@/modules/applications/dto/application-response.dto';
import {
  ApplicationsOverviewDto,
  type ApplicationsOverview,
} from '@/modules/applications/dto/applications-overview.dto';
import { ApplicationsService } from '@/modules/applications/services/applications.service';

@ApiTags('applications')
@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Get()
  @ApiOperation({ summary: 'Every tested application with totals' })
  @ApiOkResponse({ type: ApplicationsOverviewDto })
  overview(): Promise<ApplicationsOverview> {
    return this.applicationsService.overview();
  }

  @Get(':id')
  @ApiOperation({ summary: 'One application and its runs' })
  @ApiOkResponse({ type: ApplicationDetailDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  detail(@Param('id', ParseUUIDPipe) id: string): Promise<ApplicationDetail> {
    return this.applicationsService.detail(id);
  }
}
