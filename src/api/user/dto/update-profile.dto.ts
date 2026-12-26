import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength, IsEnum, IsInt, IsArray, ArrayMinSize, IsBoolean, IsDateString } from 'class-validator';
import { Gender } from '@prisma/client';

export class UpdateProfileDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  currentStep!: number;

  @ApiProperty({ example: 'John Doe', description: 'Full User name' })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Your name must be at least 2 characters long' })
  name!: string;

  @ApiProperty({ example: 'YYYY-MM-DD', description: "User's date of birth" })
  @IsOptional()
  @IsDateString()
  dob!: string;

  @ApiProperty({ example: 'Coffee enthusiast ☕ | Love hiking and photography | Looking for genuine connections...', description: 'User bio' })
  @IsOptional()
  @IsString()
  bio!: string;

  @ApiProperty({ example: '[1,2,3,4]', description: 'User interests' })
  @IsOptional()
  interests!: string[];

  @ApiProperty({ example: 'Male', enum: Gender, description: "User's gender" })
  @IsEnum(Gender, { message: 'Invalid gender, must be male, female, non_binary or Other' })
  @IsOptional()
  gender!: Gender;

  @ApiProperty({ example: 'female', description: "Interested In" })
  @IsString()
  @IsOptional()
  interestedIn!: string;

  @ApiProperty({ example: '35', description: "Preferred Max Age" })
  @IsInt()
  @IsOptional()
  preferredMaxAge!: number;

  @ApiProperty({ example: '18', description: "Preferred Min Age" })
  @IsInt()
  @IsOptional()
  preferredMinAge!: number;

  @ApiProperty({ example: 'Calm,Creative,Analytical', description: "Personality Details" })
  @IsString()
  @IsOptional()
  personalityDetails!: string;

  @ApiProperty({ example: 'Casual Hookups', description: "Relationship Goal" })
  @IsString()
  @IsOptional()
  relationshipGoal!: string;

  @ApiProperty({ example: 'Kolkata', description: "Location" })
  @IsString()
  @IsOptional()
  location!: string;

  @ApiProperty({ example: '', description: "Latitude" })
  @IsString()
  @IsOptional()
  latitude!: string;

  @ApiProperty({ example: '', description: "Longitude" })
  @IsString()
  @IsOptional()
  longitude!: string;

  @ApiProperty({ example: '10', description: "Max Distance" })
  @IsOptional()
  maxDistance!: number;

  @ApiProperty({ example: 'Student', description: "Occupation" })
  @IsString()
  @IsOptional()
  occupation!: string;

  @ApiProperty({ example: 'Employed Full-Time,Between Jobs', description: "Employment Status" })
  @IsString()
  @IsOptional()
  employmentStatus!: string;

  @ApiProperty({ example: '$25,000 - $50,000', description: "Wage Bracket" })
  @IsString()
  @IsOptional()
  wageBracket!: string;

  @ApiProperty({ example: 'Prefer Not to Say', description: "Has Kids" })
  @IsString()
  @IsOptional()
  hasKids!: string;

  @ApiProperty({ example: '173cm', description: "Height" })
  @IsString()
  @IsOptional()
  height!: string;

  @ApiProperty({ example: 'Sagittarius', description: "Star Sign" })
  @IsString()
  @IsOptional()
  starSign!: string;

  @ApiProperty({ example: '#000000', description: "Eye Color" })
  @IsString()
  @IsOptional()
  eyeColor!: string;

  @ApiProperty({ example: 'Black', description: "Hair Color" })
  @IsString()
  @IsOptional()
  hairColor!: string;

  @ApiProperty({ example: 'Average', description: "Body Type" })
  @IsString()
  @IsOptional()
  bodyType!: string;

  @ApiProperty({ example: '["occupation", "employmentStatus", "wageBracket", "hasKids", "appearance"]', description: "Profile Visibility" })
  @IsArray()
  @IsOptional()
  profileVisibility!: [];

  @ApiProperty({ example: 'true', description: "Is Face Verified" })
  @IsBoolean()
  @IsOptional()
  isFaceVerified!: boolean;

  @ApiProperty({ example: 'true', description: "Is Biometric Enabled" })
  @IsBoolean()
  @IsOptional()
  isBiometricEnabled!: boolean;

  @ApiProperty({ example: 'true', description: "Is Notification Enabled" })
  @IsBoolean()
  @IsOptional()
  notificationEnabled!: boolean;

  @ApiProperty({ example: 'true', description: "Is setup complete" })
  @IsBoolean()
  @IsOptional()
  setupComplete!: boolean;
}
