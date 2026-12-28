import { resolve } from 'node:path';
import type { ConfigService } from '@nestjs/config';
import { type Env, validateEnv } from '@/config/validation';

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  ssl: boolean;
  sslRejectUnauthorized: boolean;
}

export interface AppConfiguration {
  nodeEnv: Env['NODE_ENV'];
  port: number;
  database: DatabaseConfig;
  http: { corsOrigins: string[] };
  swagger: { enabled: boolean };
  // Absolute path of the folder that holds runs/<id>/.
  reportDir: string;
  storage: { bucket: string };
  auth: { jwksUrl: string; issuer?: string; audience?: string };
  secretsKey: string;
  allowPrivateTargets: boolean;
  workerConcurrency: number;
}

export function buildConfiguration(env: Env): AppConfiguration {
  return {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    database: {
      host: env.DB_HOST,
      port: env.DB_PORT,
      username: env.DB_USERNAME,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      ssl: env.DB_SSL,
      sslRejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED,
    },
    http: { corsOrigins: env.CORS_ORIGINS },
    swagger: { enabled: env.SWAGGER_ENABLED },
    reportDir: resolve(process.cwd(), env.REPORT_DIR),
    storage: { bucket: env.S3_BUCKET },
    auth: {
      jwksUrl: env.AUTH_JWKS_URL,
      issuer: env.AUTH_ISSUER || undefined,
      audience: env.AUTH_AUDIENCE || undefined,
    },
    secretsKey: env.SECRETS_KEY,
    allowPrivateTargets: env.ALLOW_PRIVATE_TARGETS,
    workerConcurrency: env.WORKER_CONCURRENCY,
  };
}

export function loadConfiguration(): AppConfiguration {
  return buildConfiguration(validateEnv(process.env));
}

export const CONFIG_NAMESPACE = 'app';

export function getAppConfig(configService: ConfigService): AppConfiguration {
  return configService.getOrThrow<AppConfiguration>(CONFIG_NAMESPACE);
}
