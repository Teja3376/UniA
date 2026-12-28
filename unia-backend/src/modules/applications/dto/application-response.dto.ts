import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RUN_STATES } from '@/modules/runs/constants/run-state';

export class LastRunDto {
  @ApiProperty() id!: string;
  @ApiProperty() startedAt!: string;
  @ApiProperty({ enum: RUN_STATES }) state!: string;
  @ApiProperty() passed!: number;
  @ApiProperty() failed!: number;
  @ApiProperty() skipped!: number;
}

export class ApplicationRowDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: 'http://localhost:4000' }) origin!: string;
  @ApiProperty() runs!: number;
  @ApiPropertyOptional({ type: LastRunDto }) lastRun!: LastRunDto | null;
  @ApiPropertyOptional({ description: 'passed / (passed + failed) of the last run, 0-100' }) passRate!: number | null;
}

export class ApplicationRunDto extends LastRunDto {
  @ApiPropertyOptional({ type: [String] }) selectedModules!: string[] | null;
  @ApiProperty() pagesChecked!: number;
  @ApiPropertyOptional() finishedAt!: string | null;
  @ApiPropertyOptional() error!: string | null;
}

export class ApplicationDetailDto {
  @ApiProperty() id!: string;
  @ApiProperty() origin!: string;
  @ApiProperty() runs!: number;
  @ApiProperty({ description: 'Modules tested in the last run' }) modules!: number;
  @ApiProperty({ description: 'Pages checked in the last run' }) pagesChecked!: number;
  @ApiProperty({ description: 'Failures in the last run' }) failuresNow!: number;
  @ApiProperty({ type: [ApplicationRunDto] }) runHistory!: ApplicationRunDto[];
}

export type ApplicationRow = InstanceType<typeof ApplicationRowDto>;
export type ApplicationRun = InstanceType<typeof ApplicationRunDto>;
export type ApplicationDetail = InstanceType<typeof ApplicationDetailDto>;
