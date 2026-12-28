import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CONFIG_NAMESPACE, buildConfiguration, getAppConfig } from '@/config/configuration';
import { validateEnv } from '@/config/validation';
import { MIGRATIONS_TABLE, buildSslOptions } from '@/database/data-source';
import { AllExceptionsFilter } from '@/common/filters/all-exceptions.filter';
import { AppValidationPipe } from '@/common/pipes/validation.pipe';
import { AuthModule } from '@/modules/auth/auth.module';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { ApplicationsModule } from '@/modules/applications/applications.module';
import { ReportsModule } from '@/modules/reports/reports.module';
import { RunsModule } from '@/modules/runs/runs.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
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
          autoLoadEntities: true,
          // Hard rule: schema changes only through migrations.
          synchronize: false,
          migrationsRun: false,
          migrationsTableName: MIGRATIONS_TABLE,
          logging: false,
        };
      },
    }),

    AuthModule,
    ApplicationsModule,
    RunsModule,
    ReportsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_PIPE, useClass: AppValidationPipe },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
