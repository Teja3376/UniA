import { Module } from '@nestjs/common';
import { CiController } from '@/modules/ci/controllers/ci.controller';
import { RunsModule } from '@/modules/runs/runs.module';

@Module({ imports: [RunsModule], controllers: [CiController] })
export class CiModule {}
