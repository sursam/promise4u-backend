import { Type } from 'class-transformer';
import { IsArray, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

export class CounterSettingItemDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  icon: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  value: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  suffix?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  label: string;

  @IsString()
  @IsIn(['active', 'inactive'])
  @IsOptional()
  status?: 'active' | 'inactive';
}

export class UpdateCounterSettingsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CounterSettingItemDto)
  counterSettings: CounterSettingItemDto[];
}

