import { ContactSubmissionStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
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
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateContactSubmissionDto {
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @Transform(trim)
  @IsEmail()
  @MaxLength(191)
  email: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(40)
  @Matches(/^[+()\-\s\d]*$/, { message: 'Phone number contains invalid characters' })
  phone?: string;

  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(191)
  subject: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Message is required' })
  @MaxLength(5000)
  message: string;
}

export class CreateServiceEnquiryDto {
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @Transform(trim)
  @IsEmail()
  @MaxLength(191)
  email: string;

  @Transform(trim)
  @IsString()
  @MinLength(7)
  @MaxLength(40)
  @Matches(/^(?=(?:\D*\d){7,15}\D*$)[+()\-\s\d]+$/, { message: 'Please enter a valid phone number' })
  phone: string;

  @Transform(trim)
  @IsString()
  @MaxLength(191)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Please select a valid service' })
  serviceSlug: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Message is required' })
  @MaxLength(5000)
  message: string;
}

export class ListContactSubmissionsDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(191) search?: string;
  @IsOptional() @IsEnum(ContactSubmissionStatus) status?: ContactSubmissionStatus;
  @IsOptional() @IsIn(['name', 'email', 'subject', 'status', 'createdAt', 'updatedAt']) sortBy?: string;
  @IsOptional() @IsIn(['asc', 'desc']) sortOrder?: 'asc' | 'desc';
}

export class ListServiceEnquiriesDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(191) search?: string;
  @IsOptional() @IsEnum(ContactSubmissionStatus) status?: ContactSubmissionStatus;
  @IsOptional() @IsIn(['name', 'email', 'serviceTitle', 'status', 'createdAt', 'updatedAt']) sortBy?: string;
  @IsOptional() @IsIn(['asc', 'desc']) sortOrder?: 'asc' | 'desc';
}

export class UpdateContactSubmissionStatusDto {
  @IsEnum(ContactSubmissionStatus)
  status: ContactSubmissionStatus;
}
