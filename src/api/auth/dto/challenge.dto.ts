import { IsString } from 'class-validator';

export class ChallengeDto {
  @IsString()
  deviceId?: string;
}