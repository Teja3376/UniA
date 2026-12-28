import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CONFIG_NAMESPACE, buildConfiguration, getAppConfig } from '@/config/configuration';
import { validateEnv } from '@/config/validation';
import { ENTITIES, MIGRATIONS_TABLE, buildSslOptions } from '@/database/data-source';
import { OrganizationsModule } from '@/modules/organizations/organizations.module';

// Shared by the API and the worker.
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      // npm scripts pass .env to Node. Loading it here too would let a test reach the real services.
      ignoreEnvFile: true,
      validate: validateEnv,
      load: [() => ({ [CONFIG_NAMESPACE]: buildConfiguration(validateEnv(process.env)) })],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const database = getAppConfig(config).database;
        return {
          type: 'postgres' as const,
          host: database.host,
          port: database.port,
          username: database.username,
          password: database.password,
          database: database.database,
          ssl: buildSslOptions(database.ssl, database.sslRejectUnauthorized),
          entities: ENTITIES,
          // Hard rule: schema changes only through migrations.
          synchronize: false,
          migrationsRun: false,
          migrationsTableName: MIGRATIONS_TABLE,
          logging: false,
        };
      },
    }),
    OrganizationsModule,
  ],
})
export class CoreModule {}
