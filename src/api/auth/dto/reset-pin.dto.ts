import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Length } from 'class-validator';

export class ResetPinDto {
  @ApiProperty({ example: 'user@mail.com', description: 'Enter user email' })
  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '1234', description: '4 digit OTP is required' })
  @IsNotEmpty({ message: 'OTP is required' })
  @Length(4, 4, { message: 'OTP must be 4 digits' })
  @IsString()
  otp!: string;

  @ApiProperty({ example: '1234', description: '4 digit PIN is required' })
  @IsNotEmpty({ message: 'PIN is required' })
  @Length(4, 4, { message: 'PIN must be 4 digits' })
  @IsString()
  pin!: string;
}
