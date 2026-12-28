import { Module } from '@nestjs/common';
import { CoreModule } from '@/core.module';
import { CryptoModule } from '@/infra/crypto/crypto.module';
import { CrawlerModule } from '@/modules/crawler/crawler.module';
import { ReportsModule } from '@/modules/reports/reports.module';
import { SchedulesModule } from '@/modules/schedules/schedules.module';
import { RunWorker } from '@/modules/worker/services/run-worker.service';

@Module({
  imports: [CoreModule, CryptoModule, CrawlerModule, ReportsModule, SchedulesModule],
  providers: [RunWorker],
  exports: [RunWorker],
})
export class WorkerModule {}
