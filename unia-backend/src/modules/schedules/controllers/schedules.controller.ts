import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@/common/types/authenticated-user';
import { ScheduleDto, UpdateScheduleDto } from '@/modules/schedules/dto/schedule.dto';
import { SchedulesService } from '@/modules/schedules/services/schedules.service';

@ApiTags('schedules')
@ApiBearerAuth()
@Controller()
export class SchedulesController {
  constructor(private readonly schedules: SchedulesService) {}

  @Get('organizations/:id/schedules')
  @ApiOperation({ summary: 'List schedules' })
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.schedules.list(user, id);
  }

  @Post('schedules')
  @ApiOperation({ summary: 'Create a schedule (editor)' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: ScheduleDto) {
    return this.schedules.create(user, input);
  }

  @Patch('schedules/:id')
  @ApiOperation({ summary: 'Change, pause or resume a schedule (editor)' })
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateScheduleDto) {
    return this.schedules.update(user, id, input);
  }

  @Delete('schedules/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a schedule (editor)' })
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.schedules.remove(user, id);
  }
}
