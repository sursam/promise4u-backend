import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthLoginDto } from './dto/auth-login.dto';
import { ApiKeyGuard } from '../guards/api-key/api-key.guard';
import * as Express from 'express';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ResetPinDto } from './dto/reset-pin.dto';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RegisterDto } from './dto/register.dto';
import { CreatePinDto } from './dto/create-pin.dto';
import { JwtApiGuard } from '../guards/jwt/jwt.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @UseGuards(ApiKeyGuard)
  authLogin(@Body() dto: AuthLoginDto) {
    return this.authService.authLogin(dto);
  }

  @Post('send-otp')
  @UseGuards(ApiKeyGuard)
  sendOtp(@Req() request: Express.Request) {
    return this.authService.sendOtp(request);
  }

  @Post('verify-otp')
  @UseGuards(ApiKeyGuard)
  verifyOtp(@Req() request: Express.Request) {
    return this.authService.verifyOtp(request);
  }

  @Post('reset-password')
  @UseGuards(ApiKeyGuard)
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto);
  }

  @Post('reset-pin')
  @UseGuards(ApiKeyGuard)
  async resetPin(@Body() resetPinDto: ResetPinDto) {
    return this.authService.resetPin(resetPinDto);
  }

  @Post('signup')
  @UseGuards(ApiKeyGuard)
  @Throttle({ default: { limit: 1, ttl: 60000 } })
  @ApiOperation({ summary: 'Sign up a new user' })
  @ApiResponse({ status: 201, description: 'User successfully created' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  signup(@Body() registerDto: RegisterDto) {
    return this.authService.signup(registerDto);
  }

  @Post('create-pin')
  @UseGuards(ApiKeyGuard)
  @UseGuards(JwtApiGuard)
  async createPin(@Body() createPinDto: CreatePinDto, @Req() req: Request) {
    return this.authService.createPin(createPinDto, req);
  }

  @Post('pin-login')
  @UseGuards(ApiKeyGuard)
  @UseGuards(JwtApiGuard)
  async pinLogin(@Body() createPinDto: CreatePinDto, @Req() req: Request) {
    return this.authService.pinLogin(createPinDto, req);
  }
}
