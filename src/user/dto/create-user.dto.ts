import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsPhoneNumber,
  IsOptional,
  IsString,
  Matches,
  ValidateIf,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: '1', required: false })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: 'Jane Doe', required: false })
  @ValidateIf((_, value) => value !== undefined && value !== null && value !== '')
  @IsString()
  name?: string;

  @ApiProperty({ example: 'Jane' })
  @ValidateIf((object) => !object.name)
  @IsNotEmpty()
  @IsString()
  firstName!: string;

  @ApiProperty({ example: 'Doe', required: false })
  @ValidateIf((_, value) => value !== undefined && value !== null && value !== '')
  @IsString()
  lastName?: string;

  @ApiProperty({ example: 'Eclick Softwares', required: false })
  @IsOptional()
  @IsString()
  businessName?: string;

  @ApiProperty({ example: 'Operations Manager', required: false })
  @ValidateIf((_, value) => value !== undefined && value !== null && value !== '')
  @IsString()
  designation?: string;

  @ApiProperty({ example: 'Email' })
  @ValidateIf((object) => object.roleName === 'Client')
  @IsNotEmpty()
  @Matches(/^(Email|Phone)(,\s*(Email|Phone))*$/, {
    message: 'Preferred contact method must be Email, Phone, or both',
  })
  preferredContactMethod!: string;

  @ApiProperty({ example: 'jane.doe@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '+919876543210' })
  @IsNotEmpty()
  @IsPhoneNumber(undefined, {
    message: 'Phone must be a valid international phone number',
  })
  phone!: string;

  @ApiProperty({ example: 'Admin' })
  @IsNotEmpty()
  @IsString()
  roleName!: string;

  @ApiProperty({ example: '1' })
  @IsOptional()
  @IsIn(['0', '1', 0, 1])
  status?: string | number = 1;

  @ApiProperty({ example: 'Admin1234@', required: false })
  @ValidateIf((_, value) => value !== undefined && value !== null && value !== '')
  @Matches(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, {
    message: 'Password must be at least 8 characters and include letters, numbers, and 1 special character',
  })
  password?: string;

  @ApiProperty({ example: 'Admin1234@', required: false })
  @ValidateIf((_, value) => value !== undefined && value !== null && value !== '')
  @Matches(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, {
    message: 'Confirm password must be at least 8 characters and include letters, numbers, and 1 special character',
  })
  confirmPassword?: string;
}
