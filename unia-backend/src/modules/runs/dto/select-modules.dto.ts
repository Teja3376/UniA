import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsString, MaxLength } from 'class-validator';

export class SelectModulesDto {
  @ApiProperty({ type: [String], example: ['/', 'orders', 'settings'] })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  modules!: string[];
}

export type SelectModulesInput = InstanceType<typeof SelectModulesDto>;
