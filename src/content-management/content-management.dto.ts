import { PartialType } from '@nestjs/mapped-types';
import { ServiceStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, Max, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
export class ListContentDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() service?: string;
  @IsOptional() @IsEnum(ServiceStatus) status?: ServiceStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}
export class CreatePartnerDto {
  @Transform(trim) @IsString() @IsNotEmpty() name: string;
  @Transform(trim) @IsString() @IsNotEmpty() logo: string;
  @IsOptional() @Transform(trim) @IsString() logoAltText?: string;
  @IsOptional() @Transform(trim) @IsUrl({ require_protocol: true }) websiteUrl?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) sortOrder = 0;
  @IsOptional() @IsEnum(ServiceStatus) status: ServiceStatus = ServiceStatus.active;
}
export class UpdatePartnerDto extends PartialType(CreatePartnerDto) {}
export class CreateFaqDto {
  @Transform(trim) @IsString() @IsNotEmpty() question: string;
  @IsString() @IsNotEmpty() answer: string;
  @IsOptional() @Transform(trim) @IsString() serviceId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) sortOrder = 0;
  @IsOptional() @IsEnum(ServiceStatus) status: ServiceStatus = ServiceStatus.active;
}
export class UpdateFaqDto extends PartialType(CreateFaqDto) {}
