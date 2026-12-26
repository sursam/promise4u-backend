import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';

export class CreatePinDto {
  @ApiProperty({ example: '1234', description: '4 digit PIN is required' })
  @IsNotEmpty({ message: 'PIN is required' })
  @Length(4, 4, { message: 'PIN must be 4 digits' })
  @IsString()
  pin!: string;
}
