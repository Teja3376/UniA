import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Application } from '@/modules/applications/entities/application.entity';
import { ApplicationsController } from '@/modules/applications/controllers/applications.controller';
import { ApplicationsService } from '@/modules/applications/services/applications.service';

@Module({
  imports: [TypeOrmModule.forFeature([Application])],
  controllers: [ApplicationsController],
  providers: [ApplicationsService],
  exports: [ApplicationsService],
})
export class ApplicationsModule {}
