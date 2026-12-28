import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { CHECK_KINDS, type CheckKind } from '@/modules/runs/constants/check-kind';
import { CHECK_STATUSES, type CheckStatus } from '@/modules/runs/constants/check-status';

export class ListResultsQueryDto {
  @ApiPropertyOptional({ enum: CHECK_STATUSES })
  @IsOptional()
  @IsIn(CHECK_STATUSES as unknown as string[])
  status?: CheckStatus;

  @ApiPropertyOptional({ enum: CHECK_KINDS })
  @IsOptional()
  @IsIn([...CHECK_KINDS])
  kind?: CheckKind;

  @ApiPropertyOptional({ example: 'orders' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  module?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit: number = 50;
}
