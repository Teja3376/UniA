import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RUN_STATES, type RunState } from '@/modules/runs/constants/run-state';
import { CheckResultDto, type CheckResultRecord } from '@/modules/runs/dto/check-result.dto';

export class ModuleInfoDto {
  @ApiProperty({ example: 'orders' }) name!: string;
  @ApiProperty() pages!: number;
  @ApiProperty({ type: [String] }) examples!: string[];
}

// What the dashboard polls once a second.
export class RunStatusDto {
  @ApiPropertyOptional() runId!: string | null;
  @ApiPropertyOptional() applicationId!: string | null;
  @ApiPropertyOptional() origin!: string | null;
  @ApiProperty({ enum: RUN_STATES }) state!: RunState;
  @ApiPropertyOptional({ example: 'field · /settings' }) current!: string | null;
  @ApiProperty() passed!: number;
  @ApiProperty() failed!: number;
  @ApiProperty() skipped!: number;
  @ApiProperty() pagesChecked!: number;
  @ApiProperty() pagesTotal!: number;
  @ApiPropertyOptional({ type: [ModuleInfoDto] }) modules!: ModuleInfoDto[] | null;
  @ApiPropertyOptional({ description: 'Page that asked for sign-in or a code' }) authPage!: string | null;
  @ApiPropertyOptional() error!: string | null;
  @ApiProperty({ type: [CheckResultDto], description: 'Most recent failures, newest last' })
  failures!: CheckResultRecord[];
}

export type RunStatus = InstanceType<typeof RunStatusDto>;
