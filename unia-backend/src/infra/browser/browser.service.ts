import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { chromium, type Browser, type BrowserContext } from 'playwright';

// The one place that talks to Playwright's browser process.
@Injectable()
export class BrowserService implements OnModuleDestroy {
  private browser: Browser | null = null;

  // A fresh context per run, so cookies from one run never leak into the next.
  async newContext(): Promise<BrowserContext> {
    if (!this.browser?.isConnected()) {
      this.browser = await chromium.launch({ headless: true });
    }
    return this.browser.newContext({ viewport: { width: 1440, height: 900 } });
  }

  async onModuleDestroy(): Promise<void> {
    await this.browser?.close();
    this.browser = null;
  }
}
