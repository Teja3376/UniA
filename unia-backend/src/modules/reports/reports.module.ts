import { Module } from '@nestjs/common';
import { StorageModule } from '@/infra/storage/storage.module';
import { ReportsController } from '@/modules/reports/controllers/reports.controller';
import { ReportsService } from '@/modules/reports/services/reports.service';

@Module({
  imports: [StorageModule],
  controllers: [ReportsController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
