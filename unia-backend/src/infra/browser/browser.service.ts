import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { chromium, type Browser, type BrowserContext } from 'playwright';
import { EgressProxy } from '@/infra/network/egress-proxy.service';

// The one place that talks to Playwright's browser process.
@Injectable()
export class BrowserService implements OnModuleDestroy {
  private launching: Promise<Browser> | null = null;

  constructor(private readonly proxy: EgressProxy) {}

  // A fresh context per run, so cookies from one run never leak into the next.
  async newContext(): Promise<BrowserContext> {
    if (this.launching && !(await this.launching.catch(() => null))?.isConnected()) this.launching = null;
    this.launching ??= chromium.launch({
      headless: true,
      // WebRTC would otherwise open UDP connections around the proxy.
      args: ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp'],
    });
    const browser = await this.launching;
    return browser.newContext({
      viewport: { width: 1440, height: 900 },
      serviceWorkers: 'block',
      // Chromium skips proxies for localhost unless told not to.
      proxy: { server: await this.proxy.url(), bypass: '<-loopback>' },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await (await this.launching?.catch(() => null))?.close();
    this.launching = null;
  }
}
