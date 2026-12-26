import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PageStatus, RobotsIndex } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const formBoolean = ({ value }: { value: unknown }) =>
  value === true || value === 'true';
const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const normalizeSlug = ({ value }: { value: unknown }) =>
  typeof value === 'string'
    ? value.trim() === '/'
      ? '/'
      : value.trim().replace(/^\/+|\/+$/g, '')
    : value;
const jsonObject = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

export class CreatePageDto {
  @ApiProperty({ example: 'About Us' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  title: string;

  @ApiPropertyOptional({ example: 'about-us' })
  @Transform(normalizeSlug)
  @IsOptional()
  @IsString()
  @MaxLength(191)
  @Matches(/^(?:\/|[a-z0-9]+(?:[/-][a-z0-9]+)*)$/, {
    message:
      'slug must be / for the home page or contain lowercase letters, numbers, hyphens, and forward slashes',
  })
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shortDescription?: string;

  @ApiProperty()
  @IsString()
  description: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  heading?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(191)
  metaTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  metaKeywords?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(320)
  metaDescription?: string;

  @ApiPropertyOptional({ enum: RobotsIndex, default: RobotsIndex.index })
  @IsOptional()
  @IsEnum(RobotsIndex)
  robotsIndex?: RobotsIndex;

  @ApiPropertyOptional({ enum: PageStatus, default: PageStatus.draft })
  @IsOptional()
  @IsEnum(PageStatus)
  status?: PageStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(formBoolean)
  @IsBoolean()
  removeFeatureImage?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(formBoolean)
  @IsBoolean()
  removeOgImage?: boolean;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @Transform(jsonObject)
  @IsObject({ message: 'customFields must be a JSON object' })
  customFields?: Record<string, unknown>;
}

export class UpdatePageDto extends PartialType(CreatePageDto) {}

export class UpdatePageStatusDto {
  @ApiProperty({ enum: PageStatus })
  @IsEnum(PageStatus)
  status: PageStatus;
}

export class ListPagesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: PageStatus })
  @IsOptional()
  @IsEnum(PageStatus)
  status?: PageStatus;

  @ApiPropertyOptional({
    enum: ['title', 'slug', 'status', 'createdAt', 'updatedAt', 'publishedAt'],
  })
  @IsOptional()
  @IsIn(['title', 'slug', 'status', 'createdAt', 'updatedAt', 'publishedAt'])
  sortBy: string = 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}
