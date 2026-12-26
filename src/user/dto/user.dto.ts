import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UserDto {
  @ApiProperty({ example: 'User Name or user@example.com or 9876543210' })
  @IsOptional()
  @IsString()
  searchText!: string;

  @ApiProperty({ example: '0 = Inactive, 1 = Active, 2 = Reported, 3 = Banned' })
  @IsOptional()
  status!: string;

  @ApiProperty({ example: 'Admin' })
  @IsOptional()
  @IsString()
  roleName?: string;

  @ApiProperty({ example: 'Client' })
  @IsOptional()
  @IsString()
  excludeRoleName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
