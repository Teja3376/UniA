import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@/common/types/authenticated-user';
import { CaseDto, SuiteDto, UpdateCaseDto, UpdateSuiteDto } from '@/modules/projects/dto/project.dto';
import { SuitesService } from '@/modules/projects/services/suites.service';

@ApiTags('test suites')
@ApiBearerAuth()
@Controller()
export class SuitesController {
  constructor(private readonly suites: SuitesService) {}

  @Get('projects/:id/suites')
  @ApiOperation({ summary: 'List the suites of a project' })
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.suites.list(user, id);
  }

  @Post('projects/:id/suites')
  @ApiOperation({ summary: 'Create a suite (editor)' })
  create(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: SuiteDto) {
    return this.suites.create(user, id, input);
  }

  @Get('suites/:id')
  @ApiOperation({ summary: 'A suite with its test cases' })
  detail(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.suites.detail(user, id);
  }

  @Patch('suites/:id')
  @ApiOperation({ summary: 'Change a suite (editor)' })
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateSuiteDto) {
    return this.suites.update(user, id, input);
  }

  @Delete('suites/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a suite and its test cases (editor)' })
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.suites.remove(user, id);
  }

  @Post('suites/:id/cases')
  @ApiOperation({ summary: 'Add a test case (editor)' })
  createCase(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: CaseDto) {
    return this.suites.createCase(user, id, input);
  }

  @Patch('cases/:id')
  @ApiOperation({ summary: 'Change or switch a test case on or off (editor)' })
  updateCase(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateCaseDto) {
    return this.suites.updateCase(user, id, input);
  }

  @Delete('cases/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a test case (editor)' })
  removeCase(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.suites.removeCase(user, id);
  }
}
