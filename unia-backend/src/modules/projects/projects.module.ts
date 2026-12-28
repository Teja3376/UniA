import { Module } from '@nestjs/common';
import { CryptoModule } from '@/infra/crypto/crypto.module';
import { NetworkModule } from '@/infra/network/network.module';
import { ProjectsController } from '@/modules/projects/controllers/projects.controller';
import { SuitesController } from '@/modules/projects/controllers/suites.controller';
import { ProjectsService } from '@/modules/projects/services/projects.service';
import { SuitesService } from '@/modules/projects/services/suites.service';

@Module({
  imports: [CryptoModule, NetworkModule],
  controllers: [ProjectsController, SuitesController],
  providers: [ProjectsService, SuitesService],
})
export class ProjectsModule {}
