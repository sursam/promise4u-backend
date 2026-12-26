import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, MinLength, Matches, IsString, Length } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'user@mail.com', description: 'Enter user email' })
  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '1234', description: '4 digit OTP is required' })
  @IsNotEmpty({ message: 'OTP is required' })
  @Length(4, 4, { message: 'OTP must be 4 digits' })
  @IsString()
  otp!: string;

  @ApiProperty({ example: 'NewPassword123!', description: 'New password (min 6 characters)' })
  @IsNotEmpty({ message: 'New password is required' })
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  @IsString()
  @Matches(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
  @Matches(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
  @Matches(/\d/, { message: 'Password must contain at least one number' })
  @Matches(/[\W_]/, { message: 'Password must contain at least one special character' })
  password!: string;
}
