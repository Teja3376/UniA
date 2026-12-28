import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApplicationsModule } from '@/modules/applications/applications.module';
import { CrawlerModule } from '@/modules/crawler/crawler.module';
import { ReportsModule } from '@/modules/reports/reports.module';
import { RunsController } from '@/modules/runs/controllers/runs.controller';
import { CheckResult } from '@/modules/runs/entities/check-result.entity';
import { Run } from '@/modules/runs/entities/run.entity';
import { RunsService } from '@/modules/runs/services/runs.service';

@Module({
  imports: [TypeOrmModule.forFeature([Run, CheckResult]), ApplicationsModule, CrawlerModule, ReportsModule],
  controllers: [RunsController],
  providers: [RunsService],
})
export class RunsModule {}
