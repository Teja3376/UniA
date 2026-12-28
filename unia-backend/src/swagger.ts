import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { AppConfiguration } from '@/config/configuration';

export const SWAGGER_PATH = 'api/docs';
export const SWAGGER_JSON_PATH = 'api/docs-json';

export function setupSwagger(
  app: INestApplication,
  config: AppConfiguration,
): { ui: string; json: string } {
  if (!config.swagger.enabled) {
    return { ui: '', json: '' };
  }

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('UniA API')
      .setDescription(
        'Universal web testing. Start a run with a URL, answer the sign-in and code pauses, ' +
          'pick modules, then read results per module. All routes are under `/api`.',
      )
      .setVersion('1.0.0')
      .addServer('/', 'This host')
      .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Neon Auth JWT' })
      .addTag('runs', 'Start a run, follow it live, answer its pauses')
      .addTag('reports', 'Files a run produced')
      .addTag('applications', 'Every tested website and its runs')
      .build(),
  );

  SwaggerModule.setup(SWAGGER_PATH, app, document, {
    useGlobalPrefix: false,
    jsonDocumentUrl: SWAGGER_JSON_PATH,
    customSiteTitle: 'UniA API docs',
  });

  return { ui: `/${SWAGGER_PATH}`, json: `/${SWAGGER_JSON_PATH}` };
}
