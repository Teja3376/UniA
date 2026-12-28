import { Module } from '@nestjs/common';
import { RunsModule } from '@/modules/runs/runs.module';
import { SchedulesController } from '@/modules/schedules/controllers/schedules.controller';
import { SchedulesService } from '@/modules/schedules/services/schedules.service';

@Module({
  imports: [RunsModule],
  controllers: [SchedulesController],
  providers: [SchedulesService],
  exports: [SchedulesService],
})
export class SchedulesModule {}
