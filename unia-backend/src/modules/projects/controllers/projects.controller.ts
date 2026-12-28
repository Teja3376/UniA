import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@/common/types/authenticated-user';
import {
  CreateEnvironmentDto, CreateProjectDto, SaveLoginDto, UpdateEnvironmentDto, UpdatePageDto, UpdateProjectDto,
} from '@/modules/projects/dto/project.dto';
import { ProjectsService } from '@/modules/projects/services/projects.service';

@ApiTags('projects')
@ApiBearerAuth()
@Controller()
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get('organizations/:id/projects')
  @ApiOperation({ summary: 'List projects with their environments and last runs; archived=true lists archived ones' })
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Query('archived') archived?: string) {
    return this.projects.list(user, id, archived === 'true');
  }

  @Post('organizations/:id/projects')
  @ApiOperation({ summary: 'Create a project with its first environment' })
  create(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: CreateProjectDto) {
    return this.projects.create(user, id, input);
  }

  @Get('projects/:id')
  @ApiOperation({ summary: 'A project with its environments' })
  detail(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.projects.detail(user, id);
  }

  @Patch('projects/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Rename or describe a project (editor), archive or restore it (admin)' })
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateProjectDto) {
    return this.projects.update(user, id, input);
  }

  @Post('projects/:id/environments')
  @ApiOperation({ summary: 'Add an environment (editor)' })
  createEnvironment(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: CreateEnvironmentDto) {
    return this.projects.createEnvironment(user, id, input);
  }

  @Patch('environments/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Change an environment (editor)' })
  updateEnvironment(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateEnvironmentDto) {
    return this.projects.updateEnvironment(user, id, input);
  }

  @Delete('environments/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete an environment (admin)' })
  deleteEnvironment(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.projects.deleteEnvironment(user, id);
  }

  @Put('environments/:id/login')
  @HttpCode(204)
  @ApiOperation({ summary: 'Save sign-in details for the tested site; encrypted and never returned' })
  saveLogin(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: SaveLoginDto) {
    return this.projects.saveLogin(user, id, input);
  }

  @Delete('environments/:id/login')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete the saved sign-in details' })
  deleteLogin(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.projects.saveLogin(user, id, null);
  }

  @Get('environments/:id/pages')
  @ApiOperation({ summary: 'The application map: every page found so far' })
  pages(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.projects.pages(user, id);
  }

  @Patch('pages/:id')
  @ApiOperation({ summary: 'Move a page to another module or leave it out of runs (editor)' })
  updatePage(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdatePageDto) {
    return this.projects.updatePage(user, id, input);
  }
}
