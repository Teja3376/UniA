import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@/modules/auth/services/neon-jwt.verifier';
import { AcceptInvitationDto, ChangeRoleDto, InviteDto, NameDto } from '@/modules/organizations/dto/organization.dto';
import { OrganizationsService } from '@/modules/organizations/services/organizations.service';

@ApiTags('workspaces')
@ApiBearerAuth()
@Controller()
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Get('organizations')
  @ApiOperation({ summary: 'My workspaces; the first call creates a personal one' })
  mine(@CurrentUser() user: AuthenticatedUser) {
    return this.organizations.mine(user);
  }

  @Post('organizations')
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: NameDto) {
    return this.organizations.create(user, input.name);
  }

  @Patch('organizations/:id')
  @HttpCode(204)
  rename(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: NameDto) {
    return this.organizations.rename(user, id, input.name);
  }

  @Get('organizations/:id/members')
  members(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.organizations.members(user, id);
  }

  @Patch('organizations/:id/members/:userId')
  @HttpCode(204)
  changeRole(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId') userId: string,
    @Body() input: ChangeRoleDto,
  ) {
    return this.organizations.changeRole(user, id, userId, input.role);
  }

  @Delete('organizations/:id/members/:userId')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Param('userId') userId: string) {
    return this.organizations.removeMember(user, id, userId);
  }

  @Post('organizations/:id/invitations')
  @ApiOperation({ summary: 'Create a single-use invitation link token, valid for 7 days' })
  invite(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: InviteDto) {
    return this.organizations.invite(user, id, input.role);
  }

  @Post('invitations/accept')
  accept(@CurrentUser() user: AuthenticatedUser, @Body() input: AcceptInvitationDto) {
    return this.organizations.acceptInvitation(user, input.token);
  }

  @Get('organizations/:id/api-keys')
  apiKeys(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.organizations.apiKeys(user, id);
  }

  @Post('organizations/:id/api-keys')
  @ApiOperation({ summary: 'Create an API key for CI; the full key is shown once' })
  createApiKey(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() input: NameDto) {
    return this.organizations.createApiKey(user, id, input.name);
  }

  @Delete('organizations/:id/api-keys/:keyId')
  @HttpCode(204)
  revokeApiKey(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('keyId', ParseUUIDPipe) keyId: string,
  ) {
    return this.organizations.revokeApiKey(user, id, keyId);
  }

  @Get('organizations/:id/audit')
  audit(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.organizations.auditLog(user, id);
  }
}
