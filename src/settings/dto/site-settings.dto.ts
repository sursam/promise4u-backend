import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
const optionalEmail = (_object: unknown, value: unknown) => value !== '';

export class UpdateSiteSettingsDto {
  @Transform(trim) @IsString() @MaxLength(1000) headerAddress: string;

  @Transform(trim) @IsString() @MaxLength(320)
  @ValidateIf(optionalEmail) @IsEmail()
  headerEmail: string;

  @Transform(trim) @IsString() @MaxLength(100) headerPhone: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  siteLogoAlt?: string;

  @Transform(trim) @IsString() @MaxLength(255) footerTitle: string;
  @IsString() @MaxLength(100000) footerDescription: string;
  @IsString() @MaxLength(100000) footerCopyright: string;
  @Transform(trim) @IsString() @MaxLength(100) footerPhone: string;

  @Transform(trim) @IsString() @MaxLength(320)
  @ValidateIf(optionalEmail) @IsEmail()
  footerEmail: string;

  @Transform(trim) @IsString() @MaxLength(1000) footerAddress: string;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  removeSiteLogo: boolean;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  removeFooterLogo: boolean;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  removeDefaultBanner: boolean;
}
