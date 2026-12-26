import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class SavePlanDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  title: string;

  @Transform(trim)
  @IsString()
  @MaxLength(80)
  price: string;

  @Transform(trim)
  @IsString()
  @MaxLength(80)
  period: string;

  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  points: string;

  @Transform(trim)
  @IsString()
  @MaxLength(500)
  href: string;

  @IsInt()
  @Min(0)
  sortOrder: number;

  @IsIn(['active', 'inactive'])
  status: 'active' | 'inactive';
}
