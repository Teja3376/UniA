import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from '@/app.module';
import { getAppConfig } from '@/config/configuration';
import { setupSwagger } from '@/swagger';

export const API_PREFIX = 'api/v1';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const config = getAppConfig(app.get(ConfigService));

  app.setGlobalPrefix(API_PREFIX);

  app.use(
    helmet({
      // The API serves JSON, not HTML, so a restrictive CSP is safe here.
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"] } },
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.enableCors({
    origin: config.http.corsOrigins,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept', 'Origin'],
    maxAge: 86400,
  });

  app.enableShutdownHooks();

  const swagger = setupSwagger(app, config);

  await app.listen(config.port);

  const logger = new Logger('Bootstrap');
  logger.log(`UniA API listening on http://localhost:${config.port}/${API_PREFIX}`);
  if (swagger.ui) {
    logger.log(`Swagger UI:      http://localhost:${config.port}${swagger.ui}`);
  }
}

await bootstrap();
