import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RUN_STATES } from '@/modules/runs/constants/run-state';
import { CheckResultDto, type CheckResultRecord } from '@/modules/runs/dto/check-result.dto';

export class ModuleSummaryDto {
  @ApiProperty() module!: string;
  @ApiProperty() passed!: number;
  @ApiProperty() failed!: number;
  @ApiProperty() skipped!: number;
}

export class RunSummaryDto {
  @ApiProperty() id!: string;
  @ApiProperty() applicationId!: string;
  @ApiProperty() origin!: string;
  @ApiProperty() startUrl!: string;
  @ApiProperty({ enum: RUN_STATES }) state!: string;
  @ApiProperty() maxPages!: number;
  @ApiProperty() maxDepth!: number;
  @ApiPropertyOptional({ type: [String] }) selectedModules!: string[] | null;
  @ApiProperty() pagesChecked!: number;
  @ApiProperty() passed!: number;
  @ApiProperty() failed!: number;
  @ApiProperty() skipped!: number;
  @ApiPropertyOptional() error!: string | null;
  @ApiProperty() startedAt!: string;
  @ApiPropertyOptional() finishedAt!: string | null;
  @ApiProperty({ type: [ModuleSummaryDto] }) modules!: ModuleSummaryDto[];
}

export class ResultPageDto {
  @ApiProperty({ type: [CheckResultDto] }) items!: CheckResultRecord[];
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
}

export type ModuleSummary = InstanceType<typeof ModuleSummaryDto>;
export type RunSummary = InstanceType<typeof RunSummaryDto>;
export type ResultPage = InstanceType<typeof ResultPageDto>;
