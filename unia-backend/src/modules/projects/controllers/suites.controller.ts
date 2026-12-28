import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@/modules/auth/services/neon-jwt.verifier';
import { CaseDto, SuiteDto, UpdateCaseDto, UpdateSuiteDto } from '@/modules/projects/dto/project.dto';
import { SuitesService } from '@/modules/projects/services/suites.service';

@ApiTags('test suites')
@ApiBearerAuth()
@Controller()
export class SuitesController {
  constructor(private readonly suites: SuitesService) {}

  @Get('projects/:id/suites')
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.suites.list(user, id);
  }

  @Post('projects/:id/suites')
  create(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: SuiteDto) {
    return this.suites.create(user, id, input);
  }

  @Get('suites/:id')
  detail(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.suites.detail(user, id);
  }

  @Patch('suites/:id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateSuiteDto) {
    return this.suites.update(user, id, input);
  }

  @Delete('suites/:id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.suites.remove(user, id);
  }

  @Post('suites/:id/cases')
  createCase(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: CaseDto) {
    return this.suites.createCase(user, id, input);
  }

  @Patch('cases/:id')
  updateCase(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateCaseDto) {
    return this.suites.updateCase(user, id, input);
  }

  @Delete('cases/:id')
  @HttpCode(204)
  removeCase(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.suites.removeCase(user, id);
  }
}
