import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

// Only the files a run writes; nothing else in the bucket can be asked for.
export const RUN_FILE_PATTERN = /^(failures\.xlsx|summary\.html|results\.json|shots\/[0-9a-f-]{36}\.png)$/;

export class RunFileQueryDto {
  @ApiProperty({ example: 'failures.xlsx', description: 'failures.xlsx, summary.html, results.json or shots/<id>.png' })
  @Matches(RUN_FILE_PATTERN, { message: 'path is not a run file' })
  path!: string;
}

export class RunFileLinkDto {
  @ApiProperty({ description: 'Signed storage link, valid for 5 minutes' })
  url!: string;
}

export type RunFileLink = InstanceType<typeof RunFileLinkDto>;
