import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LocationStatus } from '@prisma/client';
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
  ValidationOptions,
  registerDecorator,
} from 'class-validator';

const formBoolean = ({ value }: { value: unknown }) =>
  value === true || value === 'true';
const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const normalizeIframeUrl = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed || trimmed === '#') return trimmed;

  let target = trimmed;
  const iframeSrcMatch = trimmed.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (iframeSrcMatch && iframeSrcMatch[1]) {
    target = iframeSrcMatch[1].trim();
  }
  if (target.startsWith('//')) {
    target = `https:${target}`;
  }
  return target;
};

const isAllowedMapEmbedUrl = (value: string) => {
  try {
    const parsed = new URL(value);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.toLowerCase();
    const isGoogleMaps = (hostname === 'google.com' || hostname.endsWith('.google.com'))
      && pathname.startsWith('/maps');
    const isOpenStreetMap = ['openstreetmap.org', 'www.openstreetmap.org'].includes(hostname)
      && pathname === '/export/embed.html';
    const isBingMaps = ['bing.com', 'www.bing.com'].includes(hostname)
      && pathname.startsWith('/maps/embed');
    return isGoogleMaps || isOpenStreetMap || isBingMaps;
  } catch {
    return false;
  }
};

export function IsOptionalIframeUrl(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isOptionalIframeUrl',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          if (value === undefined || value === null) return true;
          if (typeof value !== 'string') return false;
          const trimmed = value.trim();
          if (trimmed === '' || trimmed === '#') return true;
          return isAllowedMapEmbedUrl(trimmed);
        },
        defaultMessage() {
          return '$property must be a Google Maps, OpenStreetMap, or Bing Maps embed URL, #, or left blank';
        },
      },
    });
  };
}

export class CreateLocationDto {
  @ApiProperty({ description: 'Country master ID' })
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'countryId must be a positive integer' })
  countryId: string;

  @ApiProperty({ example: 'New York' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  title: string;

  @ApiPropertyOptional({ example: 'new-york' })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @MaxLength(191)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must contain lowercase letters, numbers, and hyphens only',
  })
  slug?: string;

  @ApiPropertyOptional()
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  heading?: string;

  @ApiPropertyOptional({ description: 'Summary for location listing cards', maxLength: 1000 })
  @Transform(trimText)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  shortDescription?: string;

  @ApiPropertyOptional({
    example: 'https://www.google.com/maps/embed?pb=...',
    description: 'Embed URL, #, or left blank',
  })
  @Transform(normalizeIframeUrl)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @IsOptionalIframeUrl()
  iframeUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: LocationStatus, default: LocationStatus.active })
  @IsOptional()
  @IsEnum(LocationStatus)
  status?: LocationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(formBoolean)
  @IsBoolean()
  removeFeatureImage?: boolean;
}

export class UpdateLocationDto extends PartialType(CreateLocationDto) { }

export class UpdateLocationStatusDto {
  @ApiProperty({ enum: LocationStatus })
  @IsEnum(LocationStatus)
  status: LocationStatus;
}

export class ListLocationsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'countryId must be a positive integer' })
  countryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: LocationStatus })
  @IsOptional()
  @IsEnum(LocationStatus)
  status?: LocationStatus;

  @ApiPropertyOptional({
    enum: ['title', 'slug', 'heading', 'status', 'createdAt', 'updatedAt'],
  })
  @IsOptional()
  @IsIn(['title', 'slug', 'heading', 'status', 'createdAt', 'updatedAt'])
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
