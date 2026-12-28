import { Injectable, Logger } from '@nestjs/common';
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

  private readonly issuer?: string;
  private readonly audience?: string;

  constructor(config: ConfigService) {
    const auth = getAppConfig(config).auth;
    this.jwks = createRemoteJWKSet(new URL(auth.jwksUrl));
    this.issuer = auth.issuer;
    this.audience = auth.audience;
    if (!this.issuer || !this.audience) {
      new Logger(NeonJwtVerifier.name).warn('AUTH_ISSUER or AUTH_AUDIENCE is not set, so tokens are not checked for it');
    }
  }

  async verify(token: string): Promise<AuthenticatedUser> {
    const { payload } = await jwtVerify(token, this.jwks, {
      algorithms: ['EdDSA'],
      requiredClaims: ['sub', 'exp'],
      issuer: this.issuer,
      audience: this.audience,
    });
    return { userId: String(payload.sub), email: typeof payload.email === 'string' ? payload.email : null };
  }
}
