import { Controller, Get, Post, Body, Patch, Param, Delete, Req, Res, Header } from '@nestjs/common';
import { AuthService } from './auth.service';

import { AuthDto } from './dto/auth.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';

import { JwtAuthGuard } from './guards/jwt.guard';
import { UseGuards } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';

@ApiTags('Auth') // Groups the endpoints under "Auth" in Swagger
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signin')
  @ApiOperation({ summary: 'Sign in admin user' })
  @ApiResponse({ status: 200, description: 'Successfully authenticated' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  signin(@Body() dto: AuthDto, @Req() req: Request, @Res() res: Response) {
    return this.authService.signin(dto, req, res);
  }
  
  @SkipThrottle()
  @Get('fetch-menus')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Menu List' })
  async fetchMenus(@Req() req: any) {
    return this.authService.fetchMenus(req.user);
  }

  @Get('access-profile')
  @Header('Cache-Control', 'no-store')
  @UseGuards(JwtAuthGuard)
  @SkipThrottle()
  accessProfile(@Req() req: any) {
    return this.authService.getUserAccessProfile(req.user.id);
  }

  @Post('refresh-token')
  // @SkipThrottle()
  // @UseGuards(JwtRefreshGuard) // Guard using your Refresh Strategy
  refresh(@Req() request: Request) {
    return this.authService.refreshToken(request); // Returns new Access token
  }
}
