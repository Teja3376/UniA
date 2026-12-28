import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayNotEmpty, Equals, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUrl, Length, Matches,
  Max, MaxLength, Min, ValidateIf, ValidateNested,
} from 'class-validator';
import {
  ENVIRONMENT_TYPES, PRIORITIES, SAFETY_MODES, STEP_ACTIONS,
  type EnvironmentType, type Priority, type SafetyMode, type StepAction,
} from '@/modules/projects/constants/project.constants';
import { SELECTABLE_KINDS, type CheckKind } from '@/modules/runs/constants/check-kind';

const URL_RULE = { protocols: ['http', 'https'], require_protocol: true, require_tld: false };

export class EnvironmentSettingsDto {
  @ApiPropertyOptional({ enum: SAFETY_MODES }) @IsOptional() @IsIn([...SAFETY_MODES]) safety?: SafetyMode;

  @ApiPropertyOptional({ type: [String], example: ['/admin'] })
  @IsOptional() @IsArray() @ArrayMaxSize(100) @Matches(/^\//, { each: true, message: 'Excluded paths start with /' })
  @MaxLength(300, { each: true })
  excludedPaths?: string[];

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(500) maxPages?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(10) maxDepth?: number;
}

export class CreateEnvironmentDto extends EnvironmentSettingsDto {
  @ApiProperty({ example: 'Staging' }) @IsString() @Length(1, 60) name!: string;
  @ApiProperty({ enum: ENVIRONMENT_TYPES }) @IsIn([...ENVIRONMENT_TYPES]) type!: EnvironmentType;
  @ApiProperty() @IsUrl(URL_RULE, { message: 'Enter an http or https address' }) @MaxLength(2000) baseUrl!: string;

  @ApiProperty({ description: 'Confirms you own this address or may test it' })
  @Equals(true, { message: 'Confirm that you are allowed to test this address' })
  authorized!: boolean;
}

// The address and type are fixed: a different deployment is a different environment.
export class UpdateEnvironmentDto extends EnvironmentSettingsDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 60) name?: string;
}

export class CreateProjectDto {
  @ApiProperty() @IsString() @Length(1, 100) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @ApiProperty({ type: CreateEnvironmentDto })
  @ValidateNested() @Type(() => CreateEnvironmentDto)
  environment!: CreateEnvironmentDto;
}

export class UpdateProjectDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 100) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() archived?: boolean;
}

export class SaveLoginDto {
  @ApiProperty() @IsString() @Length(1, 320) email!: string;
  @ApiProperty({ format: 'password' }) @IsString() @Length(1, 512) password!: string;
}

export class UpdatePageDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() excluded?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 200) module?: string;
}

export class SuiteDto {
  @ApiProperty() @IsString() @Length(1, 100) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @ApiPropertyOptional({ enum: SELECTABLE_KINDS, isArray: true })
  @IsOptional() @IsArray() @IsIn([...SELECTABLE_KINDS], { each: true })
  kinds?: CheckKind[];
  @ApiPropertyOptional({ type: [String] })
  @IsOptional() @IsArray() @ArrayMaxSize(500) @IsString({ each: true }) @MaxLength(200, { each: true })
  modules?: string[];
}

export class UpdateSuiteDto extends PartialType(SuiteDto) {}

export class TestStepDto {
  @ApiProperty({ enum: STEP_ACTIONS }) @IsIn([...STEP_ACTIONS]) action!: StepAction;

  @ApiPropertyOptional()
  @ValidateIf((s: TestStepDto) => ['click', 'fill', 'expect_visible'].includes(s.action) || s.target !== undefined)
  @IsString() @Length(1, 200, { message: 'Say which button, link or field to use' })
  target?: string;

  @ApiPropertyOptional()
  @ValidateIf((s: TestStepDto) => ['goto', 'expect_text', 'expect_url'].includes(s.action) || s.value !== undefined)
  @IsString() @MaxLength(1000) @Matches(/\S/, { message: 'This step needs a value' })
  value?: string;
}

export class CaseDto {
  @ApiProperty() @IsString() @Length(1, 200) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @ApiPropertyOptional({ enum: PRIORITIES }) @IsOptional() @IsIn([...PRIORITIES]) priority?: Priority;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() enabled?: boolean;
  @ApiProperty({ type: [TestStepDto] })
  @IsArray() @ArrayNotEmpty({ message: 'Add at least one step' }) @ArrayMaxSize(50)
  @ValidateNested({ each: true }) @Type(() => TestStepDto)
  steps!: TestStepDto[];
}

export class UpdateCaseDto extends PartialType(CaseDto) {}
