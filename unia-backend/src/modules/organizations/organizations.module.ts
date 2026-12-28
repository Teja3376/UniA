import { Global, Module } from '@nestjs/common';
import { OrganizationsController } from '@/modules/organizations/controllers/organizations.controller';
import { AccessService } from '@/modules/organizations/services/access.service';
import { OrganizationsService } from '@/modules/organizations/services/organizations.service';

// Global because every feature module checks access through AccessService.
@Global()
@Module({
  controllers: [OrganizationsController],
  providers: [AccessService, OrganizationsService],
  exports: [AccessService],
})
export class OrganizationsModule {}
