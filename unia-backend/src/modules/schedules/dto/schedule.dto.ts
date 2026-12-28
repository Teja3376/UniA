import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsTimeZone, IsUUID, Length, Matches, Max, Min } from 'class-validator';

export class ScheduleDto {
  @ApiProperty() @IsString() @Length(1, 100) name!: string;
  @ApiProperty() @IsUUID() environmentId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() suiteId?: string | null;
  @ApiProperty({ enum: ['daily', 'weekly'] }) @IsIn(['daily', 'weekly']) frequency!: 'daily' | 'weekly';
  @ApiPropertyOptional({ description: '0 = Sunday' }) @IsOptional() @IsInt() @Min(0) @Max(6) weekday?: number;
  @ApiProperty({ example: '06:30' }) @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Use a time like 06:30' }) timeOfDay!: string;
  @ApiProperty({ example: 'Asia/Kolkata' }) @IsTimeZone() timezone!: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() enabled?: boolean;
}

export class UpdateScheduleDto extends PartialType(ScheduleDto) {}
