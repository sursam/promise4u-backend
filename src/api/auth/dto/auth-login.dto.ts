import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsEmail } from 'class-validator';

export class AuthLoginDto {

  @ApiProperty({ example: 'user@example.com', description: "user's email address" })
  @IsEmail({}, { message: 'Invalid email format' })
  email!: string;

  @ApiProperty({ example: 'strongpassword' })
  @IsNotEmpty()
  password!: string;

}
