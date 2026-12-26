import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsInt, IsOptional, IsString, Matches, MaxLength, Min, Max } from 'class-validator';

export class SaveMenuDto {
  @IsOptional() @Matches(/^[1-9]\d*$/) id?: string;
  @IsString() @MaxLength(99) name: string;
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @MaxLength(100) slug: string;
  @IsOptional() @Matches(/^[1-9]\d*$/) parentId?: string;
  @IsString() @MaxLength(150) @Matches(/^(?:\/?[a-zA-Z0-9][a-zA-Z0-9/_-]*|#|)$/) link: string;
  @IsString() @MaxLength(100) @Matches(/^[a-zA-Z0-9_-]*$/) icon: string;
  @IsInt() @Min(0) @Max(2147483647) order: number;
  @IsBoolean() isActive: boolean;
  @IsBoolean() display: boolean;
  @IsArray() @ArrayUnique() @ArrayMaxSize(30) @Matches(/^[a-z][a-z0-9-]{0,49}$/, { each: true }) actions: string[];
}
