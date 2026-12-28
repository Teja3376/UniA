import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { getAppConfig } from '@/config/configuration';

export interface AuthenticatedUser {
  userId: string;
  email: string | null;
}

// Checks a Neon Auth JWT: signature against the JWKS (keys cached and refreshed by jose), and expiry.
@Injectable()
export class NeonJwtVerifier {
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(config: ConfigService) {
    this.jwks = createRemoteJWKSet(new URL(getAppConfig(config).auth.jwksUrl));
  }

  async verify(token: string): Promise<AuthenticatedUser> {
    // shortcut: issuer and audience are not pinned; add them once the token's iss/aud are confirmed.
    const { payload } = await jwtVerify(token, this.jwks, { algorithms: ['EdDSA'], requiredClaims: ['sub', 'exp'] });
    return { userId: String(payload.sub), email: typeof payload.email === 'string' ? payload.email : null };
  }
}
