import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

// Either { email, password } or { otp }. Values are handed straight to the waiting crawler
// (encrypted, and deleted once read) and never logged or echoed back.
export class SubmitAuthDto {
  @ApiPropertyOptional({ description: 'Email or username for the site under test' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(320)
  email?: string;

  @ApiPropertyOptional({ format: 'password' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(512)
  password?: string;

  @ApiPropertyOptional({ example: '123456' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9]{3,12}$/, { message: 'otp must be 3-12 letters or digits' })
  otp?: string;
}

export type SubmitAuthInput = InstanceType<typeof SubmitAuthDto>;
