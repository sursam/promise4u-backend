import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsString,
  IsUrl,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class SocialSettingItemDto {
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  iconClassName: string;

  @Transform(trim)
  @IsString()
  @MaxLength(100)
  iconName: string;

  @Transform(trim)
  @IsString()
  @MaxLength(2048)
  @ValidateIf((_object, value) => value !== '')
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  url: string;
}

export class UpdateSocialSettingsDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SocialSettingItemDto)
  socialSettings: SocialSettingItemDto[];
}
