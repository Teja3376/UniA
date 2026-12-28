import { Module } from '@nestjs/common';
import { BrowserModule } from '@/infra/browser/browser.module';
import { AuthStepService } from '@/modules/crawler/services/auth-step.service';
import { CaseRunnerService } from '@/modules/crawler/services/case-runner.service';
import { ChecksService } from '@/modules/crawler/services/checks.service';
import { CrawlerService } from '@/modules/crawler/services/crawler.service';

// Internal module: no controller. RunWorker drives it through CrawlerService.
@Module({
  imports: [BrowserModule],
  providers: [CrawlerService, AuthStepService, ChecksService, CaseRunnerService],
  exports: [CrawlerService],
})
export class CrawlerModule {}
