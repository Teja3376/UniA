import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getAppConfig } from '@/config/configuration';
import { isPublicAddress } from '@/infra/network/addresses';

export class BlockedTargetError extends Error {}

// Decides which hosts UniA may reach.
@Injectable()
export class TargetPolicy {
  private readonly allowPrivate: boolean;

  constructor(config: ConfigService) {
    this.allowPrivate = getAppConfig(config).allowPrivateTargets;
  }

  // Resolves the host and returns the address to dial. Refuses if ANY answer is private.
  async resolve(hostname: string): Promise<string> {
    const host = hostname.replace(/^\[|\]$/g, '');
    const addresses = isIP(host) ? [host] : (await lookup(host, { all: true, verbatim: false })).map((a) => a.address);
    if (addresses.length === 0) throw new Error(`No address for ${host}`);
    if (!this.allowPrivate && !addresses.every(isPublicAddress)) {
      throw new BlockedTargetError(`${host} is a private or internal address`);
    }
    return addresses[0];
  }

  // For user input: a clear 400 before anything is saved. The proxy checks again on every connection.
  async assertUrl(input: string): Promise<URL> {
    const url = new URL(input);
    if (url.username || url.password) throw new BadRequestException('Leave the username and password out of the address');
    try {
      await this.resolve(url.hostname);
    } catch (error) {
      throw new BadRequestException(
        error instanceof BlockedTargetError ? `${error.message}, so UniA will not test it` : `Could not find ${url.hostname}`,
      );
    }
    return url;
  }
}
