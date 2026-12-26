import { FrontendMenuStatus, FrontendMenuTarget, FrontendMenuType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const positiveId = /^[1-9]\d*$/;
const menuUrl = /^(?:https?:\/\/[^\s]+|\/(?!\/)[^\s]*|#[^\s]*)$/i;

export class ListFrontendMenusDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class CreateFrontendMenuDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  title: string;

  @IsEnum(FrontendMenuType)
  type: FrontendMenuType;

  @ValidateIf((dto: CreateFrontendMenuDto) => dto.type === FrontendMenuType.page)
  @IsString()
  @Matches(positiveId)
  pageId?: string | null;

  @ValidateIf((dto: CreateFrontendMenuDto) => dto.type === FrontendMenuType.custom_url)
  @IsString()
  @MaxLength(2048)
  @Matches(menuUrl, { message: 'URL must be an http(s) URL, an internal path beginning with /, or an anchor beginning with #' })
  url?: string | null;

  @IsOptional()
  @IsString()
  @Matches(positiveId)
  parentId?: string | null;

  @IsEnum(FrontendMenuTarget)
  target: FrontendMenuTarget;

  @IsInt()
  @Min(0)
  @Max(2147483647)
  sortOrder: number;

  @IsEnum(FrontendMenuStatus)
  status: FrontendMenuStatus;
}

export class UpdateFrontendMenuDto extends CreateFrontendMenuDto {}

export class UpdateFrontendMenuStatusDto {
  @IsEnum(FrontendMenuStatus)
  status: FrontendMenuStatus;
}

export class ReorderFrontendMenuItemDto {
  @IsString()
  @Matches(positiveId)
  id: string;

  @IsOptional()
  @IsString()
  @Matches(positiveId)
  parentId?: string | null;

  @IsInt()
  @Min(0)
  @Max(2147483647)
  sortOrder: number;
}

export class ReorderFrontendMenusDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ArrayUnique((item: ReorderFrontendMenuItemDto) => item.id)
  @ValidateNested({ each: true })
  @Type(() => ReorderFrontendMenuItemDto)
  items: ReorderFrontendMenuItemDto[];
}
