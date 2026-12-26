import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ListRoleDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  searchText?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  status?: string;
}

export class SaveRoleDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  rolePrefix?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class RoleSlugDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  slug!: string;
}

export class UpdateRoleStatusDto extends RoleSlugDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean;
}

export class UpdateRolePermissionsDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  roleId!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  permissionKeys!: string[];
}
