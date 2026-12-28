import { ApiProperty } from '@nestjs/swagger';
import { ApplicationRowDto, type ApplicationRow } from '@/modules/applications/dto/application-response.dto';

export class OverviewTotalsDto {
  @ApiProperty() applications!: number;
  @ApiProperty() runs!: number;
  @ApiProperty() checks!: number;
  @ApiProperty({ description: 'Failures in each application’s last run, summed' }) openFailures!: number;
}

export class ApplicationsOverviewDto {
  @ApiProperty({ type: OverviewTotalsDto }) totals!: OverviewTotalsDto;
  @ApiProperty({ type: [ApplicationRowDto] }) items!: ApplicationRow[];
}

export type ApplicationsOverview = InstanceType<typeof ApplicationsOverviewDto>;
