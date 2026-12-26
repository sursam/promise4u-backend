import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ServiceStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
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
} from 'class-validator';

const formBoolean = ({ value }: { value: unknown }) =>
  value === true || value === 'true';
const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateServiceDto {
  @ApiProperty({ example: 'NRI Parents Care' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(191, { message: 'Title cannot exceed 191 characters' })
  title: string;

  @ApiPropertyOptional({ example: 'nri-parents-care' })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @MaxLength(191, { message: 'Slug cannot exceed 191 characters' })
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must contain lowercase letters, numbers, and hyphens only',
  })
  slug?: string;

  @ApiPropertyOptional({ example: 'Comprehensive NRI Parents Care' })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Heading cannot exceed 255 characters' })
  heading?: string;

  @ApiProperty({ example: 'Caregiver visits and family updates for families who live away.' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Short description is required' })
  shortDescription: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'JSON-encoded content for the service detail layout' })
  @IsOptional()
  @IsString()
  @MaxLength(50000)
  details?: string;

  @ApiPropertyOptional({ enum: ServiceStatus, default: ServiceStatus.active })
  @IsOptional()
  @IsEnum(ServiceStatus)
  status?: ServiceStatus;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(formBoolean)
  @IsBoolean()
  showHome?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(formBoolean)
  @IsBoolean()
  show_home?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(formBoolean)
  @IsBoolean()
  removeFeatureImage?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(formBoolean)
  @IsBoolean()
  removeServiceBanner?: boolean;

}

export class UpdateServiceDto extends PartialType(CreateServiceDto) {}

export class UpdateServiceStatusDto {
  @ApiProperty({ enum: ServiceStatus })
  @IsEnum(ServiceStatus)
  status: ServiceStatus;
}

export class ListServicesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ServiceStatus })
  @IsOptional()
  @IsEnum(ServiceStatus)
  status?: ServiceStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(formBoolean)
  @IsBoolean()
  showHome?: boolean;

  @ApiPropertyOptional({
    enum: ['title', 'slug', 'heading', 'status', 'showHome', 'createdAt', 'updatedAt'],
  })
  @IsOptional()
  @IsIn(['title', 'slug', 'heading', 'status', 'showHome', 'createdAt', 'updatedAt'])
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

