import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { SELECTABLE_KINDS, type CheckKind } from '@/modules/runs/constants/check-kind';
import { RUN_STATES, type RunState } from '@/modules/runs/constants/run-state';

export class StartRunDto {
  @ApiProperty() @IsUUID() environmentId!: string;

  @ApiPropertyOptional({ description: 'Run a saved suite instead of choosing checks here' })
  @IsOptional() @IsUUID()
  suiteId?: string;

  @ApiPropertyOptional({ enum: SELECTABLE_KINDS, isArray: true })
  @IsOptional() @IsArray() @ArrayNotEmpty() @IsIn([...SELECTABLE_KINDS], { each: true })
  kinds?: CheckKind[];

  @ApiPropertyOptional({ type: [String], description: 'Leave out to choose after discovery; [] tests everything' })
  @IsOptional() @IsArray() @ArrayMaxSize(500) @IsString({ each: true }) @MaxLength(200, { each: true })
  modules?: string[];

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(500) maxPages?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(10) maxDepth?: number;
}

export class CiRunDto {
  @ApiProperty() @IsUUID() environmentId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() suiteId?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^[0-9a-f]{7,64}$/i, { message: 'commitSha must be a commit hash' }) commitSha?: string;
}

export class ListRunsQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() projectId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() suiteId?: string;
  @ApiPropertyOptional({ enum: RUN_STATES }) @IsOptional() @IsIn([...RUN_STATES]) state?: RunState;
  @ApiPropertyOptional({ default: 1 }) @Type(() => Number) @IsInt() @Min(1) page: number = 1;
  @ApiPropertyOptional({ default: 25 }) @Type(() => Number) @IsInt() @Min(1) @Max(100) limit: number = 25;
}

export class CompareQueryDto {
  @ApiPropertyOptional({ description: 'Defaults to the previous finished run of the same environment and suite' })
  @IsOptional() @IsUUID()
  with?: string;
}
