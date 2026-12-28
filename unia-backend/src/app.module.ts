import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AllExceptionsFilter } from '@/common/filters/all-exceptions.filter';
import { AppValidationPipe } from '@/common/pipes/validation.pipe';
import { CoreModule } from '@/core.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { CiModule } from '@/modules/ci/ci.module';
import { ProjectsModule } from '@/modules/projects/projects.module';
import { RunsModule } from '@/modules/runs/runs.module';
import { SchedulesModule } from '@/modules/schedules/schedules.module';

@Module({
  imports: [
    CoreModule,
    // shortcut: counted per API process; use a shared store when running more than one.
    ThrottlerModule.forRoot({ throttlers: [{ limit: 600, ttl: 60_000 }], errorMessage: 'Too many requests. Wait a minute and try again.' }),
    AuthModule,
    ProjectsModule,
    RunsModule,
    SchedulesModule,
    CiModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_PIPE, useClass: AppValidationPipe },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
