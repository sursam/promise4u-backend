import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TestimonialStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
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

const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const optionalDate = ({ value }: { value: unknown }) =>
  value === '' ? null : value;

const optionalRating = ({ value }: { value: unknown }) =>
  value === '' || value === null
    ? null
    : value === undefined
      ? undefined
      : Number(value);

export class CreateTestimonialDto {
  @ApiProperty({ example: 'John Smith' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(191, { message: 'Name cannot exceed 191 characters' })
  name: string;

  @ApiPropertyOptional({ example: '2026-10-28', format: 'date' })
  @Transform(optionalDate)
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Date must use YYYY-MM-DD format',
  })
  @IsDateString({ strict: true }, { message: 'Date must be a valid date' })
  date?: string | null;

  @ApiProperty({ example: '<p>Excellent service and very professional.</p>' })
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Short description is required' })
  shortDescription: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 5, nullable: true })
  @Transform(optionalRating)
  @IsOptional()
  @IsInt({ message: 'Rating must be a whole number' })
  @Min(1, { message: 'Rating must be between 1 and 5' })
  @Max(5, { message: 'Rating must be between 1 and 5' })
  rating?: number | null;

  @ApiPropertyOptional({
    enum: TestimonialStatus,
    default: TestimonialStatus.active,
  })
  @IsOptional()
  @IsEnum(TestimonialStatus)
  status?: TestimonialStatus;
}

export class UpdateTestimonialDto extends PartialType(CreateTestimonialDto) {}

export class UpdateTestimonialStatusDto {
  @ApiProperty({ enum: TestimonialStatus })
  @IsEnum(TestimonialStatus)
  status: TestimonialStatus;
}

export class ListTestimonialsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: TestimonialStatus })
  @IsOptional()
  @IsEnum(TestimonialStatus)
  status?: TestimonialStatus;

  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @Transform(optionalRating)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number | null;

  @ApiPropertyOptional({
    enum: ['name', 'date', 'rating', 'status', 'createdAt', 'updatedAt'],
  })
  @IsOptional()
  @IsIn(['name', 'date', 'rating', 'status', 'createdAt', 'updatedAt'])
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
