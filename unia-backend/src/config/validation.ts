import { Transform, plainToInstance } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

const booleanString = () =>
  Transform(({ value }) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      const lower = value.trim().toLowerCase();
      return lower === 'true' || lower === '1' || lower === 'yes';
    }
    return Boolean(value);
  });

const toInt = () => Transform(({ value }) => Number.parseInt(String(value), 10));

const toStringArray = () =>
  Transform(({ value }) => {
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string') return [];
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  });

export class EnvironmentVariables {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV: string = 'development';

  @toInt()
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 8000;

  // --- Database -----------------------------------------------------------
  @IsString()
  @MinLength(1)
  DB_HOST: string = 'localhost';

  @toInt()
  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT: number = 5432;

  @IsString()
  @MinLength(1)
  DB_USERNAME: string = 'postgres';

  @IsString()
  DB_PASSWORD: string = '';

  @IsString()
  @MinLength(1)
  DB_NAME: string = 'unia';

  @booleanString()
  @IsBoolean()
  DB_SSL: boolean = false;

  @booleanString()
  @IsBoolean()
  DB_SSL_REJECT_UNAUTHORIZED: boolean = false;

  // --- HTTP ---------------------------------------------------------------
  @toStringArray()
  @IsArray()
  @IsString({ each: true })
  CORS_ORIGINS: string[] = ['http://localhost:3000'];

  @booleanString()
  @IsBoolean()
  SWAGGER_ENABLED: boolean = false;

  // --- Run output ---------------------------------------------------------
  // Relative to the backend folder. Each run gets runs/<id>/ inside it.
  @IsString()
  @MinLength(1)
  REPORT_DIR: string = 'qa-report';

  // --- Object storage (S3-compatible, Neon) --------------------------------
  // Endpoint and keys come from the standard AWS_* variables the SDK reads itself.
  @IsString()
  @MinLength(1)
  S3_BUCKET: string = 'assets';

  // --- Neon Auth ----------------------------------------------------------
  // Every API call must carry a Neon Auth JWT signed by a key in this set.
  @IsUrl({ require_tld: false, protocols: ['https', 'http'], require_protocol: true })
  AUTH_JWKS_URL!: string;

  // Set both once you know the values in your tokens; a token with another issuer or audience is then refused.
  @IsOptional()
  @IsString()
  AUTH_ISSUER?: string;

  @IsOptional()
  @IsString()
  AUTH_AUDIENCE?: string;

  // --- Safety -------------------------------------------------------------
  // 32 random bytes, base64. Encrypts tested-site sign-in details. Create with: openssl rand -base64 32
  @Matches(/^[A-Za-z0-9+/]{43}=$/, { message: 'SECRETS_KEY must be 32 bytes in base64 (openssl rand -base64 32)' })
  SECRETS_KEY!: string;

  // Lets runs reach localhost and private networks. Only for testing sites on your own machine.
  @booleanString()
  @IsBoolean()
  ALLOW_PRIVATE_TARGETS: boolean = false;

  // --- Worker -------------------------------------------------------------
  @toInt()
  @IsInt()
  @Min(1)
  @Max(10)
  WORKER_CONCURRENCY: number = 2;
}

export type Env = InstanceType<typeof EnvironmentVariables>;

export function validateEnv(raw: Record<string, unknown> = process.env): Env {
  const instance = plainToInstance(EnvironmentVariables, raw, {
    enableImplicitConversion: false,
  });
  const errors = validateSync(instance, { skipMissingProperties: false });

  if (errors.length > 0) {
    const details = errors
      .map((e) => `${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`)
      .join('; ');
    throw new Error(`Invalid environment configuration -> ${details}`);
  }

  const jwks = new URL(instance.AUTH_JWKS_URL);
  const loopback = ['localhost', '127.0.0.1'].includes(jwks.hostname);
  if (jwks.protocol !== 'https:' && !(loopback && instance.NODE_ENV !== 'production')) {
    throw new Error('Invalid environment configuration -> AUTH_JWKS_URL must use https');
  }

  return instance;
}
