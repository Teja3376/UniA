import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Length } from 'class-validator';
import { INVITE_ROLES, ROLES, type Role } from '@/modules/organizations/constants';

export class NameDto {
  @ApiProperty() @IsString() @Length(1, 100) name!: string;
}

export class InviteDto {
  @ApiProperty({ enum: INVITE_ROLES }) @IsIn([...INVITE_ROLES]) role!: Role;
}

export class ChangeRoleDto {
  @ApiProperty({ enum: ROLES }) @IsIn([...ROLES]) role!: Role;
}

export class AcceptInvitationDto {
  @ApiProperty() @IsString() @Length(20, 100) token!: string;
}
