import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CustomFieldStatus, CustomFieldType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CustomFieldOptionDto {
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Option label is required' })
  @MaxLength(191)
  label: string;

  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Option value is required' })
  @MaxLength(191)
  value: string;
}

export class RepeaterSubFieldDto {
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Repeater field label is required' })
  @MaxLength(191)
  label: string;

  @Transform(trimText)
  @IsString()
  @Matches(/^[a-z][a-z0-9_]*$/, {
    message: 'Repeater field name must use lowercase letters, numbers, and underscores',
  })
  @MaxLength(191)
  name: string;

  @IsEnum(CustomFieldType)
  type: CustomFieldType;

  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CustomFieldOptionDto)
  options?: CustomFieldOptionDto[];
}

export class CustomFieldPageAssignmentDto {
  @IsString()
  pageId: string;

  @IsOptional()
  @IsString()
  groupId?: string;
}

export class CreateCustomFieldDto {
  @ApiProperty({ example: 'Hero Title' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Field label is required' })
  @MaxLength(191)
  label: string;

  @ApiProperty({ example: 'hero_title' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Field name is required' })
  @Matches(/^[a-z][a-z0-9_]*$/, {
    message: 'Field name must use lowercase letters, numbers, and underscores',
  })
  @MaxLength(191)
  name: string;

  @ApiProperty({ enum: CustomFieldType })
  @IsEnum(CustomFieldType)
  type: CustomFieldType;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @ApiPropertyOptional({ enum: CustomFieldStatus, default: CustomFieldStatus.active })
  @IsOptional()
  @IsEnum(CustomFieldStatus)
  status?: CustomFieldStatus;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(999999)
  sortOrder?: number;

  @ApiPropertyOptional({ type: [CustomFieldOptionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CustomFieldOptionDto)
  options?: CustomFieldOptionDto[];

  @ApiPropertyOptional({ type: [RepeaterSubFieldDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RepeaterSubFieldDto)
  repeaterFields?: RepeaterSubFieldDto[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  pageIds?: string[];

  @ApiPropertyOptional({ type: [CustomFieldPageAssignmentDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CustomFieldPageAssignmentDto)
  pageAssignments?: CustomFieldPageAssignmentDto[];
}

export class UpdateCustomFieldDto extends PartialType(CreateCustomFieldDto) {}

export class UpdateCustomFieldStatusDto {
  @ApiProperty({ enum: CustomFieldStatus })
  @IsEnum(CustomFieldStatus)
  status: CustomFieldStatus;
}

export class ListCustomFieldsDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(CustomFieldStatus)
  status?: CustomFieldStatus;

  @IsOptional()
  @IsEnum(CustomFieldType)
  type?: CustomFieldType;

  @IsOptional()
  @IsIn(['label', 'name', 'type', 'isRequired', 'status', 'sortOrder', 'createdAt', 'updatedAt'])
  sortBy: string = 'sortOrder';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrderDirection: 'asc' | 'desc' = 'asc';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}

export class PageOptionsDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 100;
}

export class CreateCustomFieldGroupDto {
  @IsString()
  pageId: string;

  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Group name is required' })
  @MaxLength(191)
  name: string;

  @IsOptional()
  @IsEnum(CustomFieldStatus)
  status?: CustomFieldStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(999999)
  sortOrder?: number;
}

export class UpdateCustomFieldGroupDto extends PartialType(CreateCustomFieldGroupDto) {}

export class ListCustomFieldGroupsDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  pageId?: string;

  @IsOptional()
  @IsEnum(CustomFieldStatus)
  status?: CustomFieldStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}
