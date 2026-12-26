import { IsString } from 'class-validator';

export class VerifyDto {
  @IsString()
  deviceId?: string;

  @IsString()
  signature?: string;
}