import { Module } from '@nestjs/common';
import { StorageModule } from '@/infra/storage/storage.module';
import { ReportsService } from '@/modules/reports/services/reports.service';

@Module({
  imports: [StorageModule],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
