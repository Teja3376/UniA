import { Module } from '@nestjs/common';
import { NetworkModule } from '@/infra/network/network.module';
import { BrowserService } from '@/infra/browser/browser.service';

@Module({
  imports: [NetworkModule],
  providers: [BrowserService],
  exports: [BrowserService],
})
export class BrowserModule {}
