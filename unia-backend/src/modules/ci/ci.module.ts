import { Module } from '@nestjs/common';
import { CiController } from '@/modules/ci/controllers/ci.controller';
import { CiService } from '@/modules/ci/services/ci.service';
import { RunsModule } from '@/modules/runs/runs.module';

@Module({ imports: [RunsModule], controllers: [CiController], providers: [CiService] })
export class CiModule {}
