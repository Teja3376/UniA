import { Module } from '@nestjs/common';
import { CryptoModule } from '@/infra/crypto/crypto.module';
import { ReportsModule } from '@/modules/reports/reports.module';
import { RunsController } from '@/modules/runs/controllers/runs.controller';
import { RunsService } from '@/modules/runs/services/runs.service';

@Module({
  imports: [CryptoModule, ReportsModule],
  controllers: [RunsController],
  providers: [RunsService],
  exports: [RunsService],
})
export class RunsModule {}
