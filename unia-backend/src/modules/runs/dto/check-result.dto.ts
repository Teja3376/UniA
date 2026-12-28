import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CHECK_KINDS, type CheckKind } from '@/modules/runs/constants/check-kind';
import { CHECK_STATUSES, type CheckStatus } from '@/modules/runs/constants/check-status';
import { VIEWPORTS, type Viewport } from '@/modules/runs/constants/viewport';

export const CLASSIFICATIONS = ['application', 'authentication', 'network', 'timeout', 'test', 'inconclusive'] as const;
export type Classification = (typeof CLASSIFICATIONS)[number];

// What the browser reported on the page around a failure. Query strings are removed.
export interface Evidence {
  console: string[];
  requests: string[];
}

// One check as the crawler produces it, the report writes it and the API returns it.
export class CheckResultDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: 'orders' }) module!: string;
  @ApiProperty({ example: '/orders' }) url!: string;
  @ApiProperty({ enum: CHECK_KINDS }) kind!: CheckKind;
  @ApiProperty({ example: 'GET /api/orders' }) name!: string;
  @ApiProperty({ enum: VIEWPORTS }) viewport!: Viewport;
  @ApiProperty({ enum: CHECK_STATUSES }) status!: CheckStatus;
  @ApiProperty({ example: '200-399' }) expected!: string;
  @ApiProperty({ example: '500' }) actual!: string;
  @ApiPropertyOptional({ description: 'Path for GET /runs/:id/files, such as shots/<id>.png' }) screenshot?: string;
  @ApiPropertyOptional({ enum: CLASSIFICATIONS }) classification?: Classification;
  @ApiPropertyOptional() evidence?: Evidence;
  @ApiPropertyOptional() createdAt?: Date;
}

export type CheckResultRecord = InstanceType<typeof CheckResultDto>;
