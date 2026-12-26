import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { UserService } from './user.service';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtApiGuard } from '../guards/jwt/jwt.guard';
import { FilesInterceptor } from '@nestjs/platform-express';
import { SetPrimaryImageDto } from './dto/set-primary-image.dto';
import { multerConfig } from '../../common/config/multer.config';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('fetch-profile')
  @SkipThrottle()
  @UseGuards(JwtApiGuard)
  @ApiOperation({ summary: 'Fetch profile' })
  @ApiResponse({ status: 201, description: 'Profile fetched successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  fetchProfile(@Req() req: Request) {
    return this.userService.fetchProfile(req);
  }

  @Post('update-profile')
  @SkipThrottle()
  @UseGuards(JwtApiGuard)
  @ApiOperation({ summary: 'User profile update' })
  @ApiResponse({ status: 201, description: 'Profile updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  updateProfile(@Body() updateProfileDto: UpdateProfileDto, @Req() req: Request) {
    return this.userService.updateProfile(updateProfileDto, req);
  }

  @Delete(':id')
  @UseGuards(JwtApiGuard)
  @ApiOperation({ summary: 'Delete user profile' })
  deleteUser(@Param('id') id: string) {
    return this.userService.deleteUser(id);
  }

  @Post('profile-images')
  @UseInterceptors(
    FilesInterceptor('photos', 10, multerConfig),
  )
  async uploadProfileImages(
    @Req() req: Request,
    @UploadedFiles() files: Express.Multer.File[],
    @Body('isEdit') isEdit: boolean
  ) {
    return this.userService.uploadProfileImages(
      req,
      files,
      isEdit
    );
  }

  @Patch('profile-images/primary')
  async setPrimaryImage(
    @Req() req,
    @Body() dto: SetPrimaryImageDto,
  ) {
    return this.userService.setPrimaryImage(
      req.user.id,
      Number(dto.imageId),
    );
  }

  @Get('fetch-profile-images')
  @SkipThrottle()
  @UseGuards(JwtApiGuard)
  @ApiOperation({ summary: 'Fetch profile images' })
  @ApiResponse({ status: 201, description: 'Profile images fetched successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  fetchProfileImages(@Req() req: Request) {
    return this.userService.fetchProfileImages(req);
  }
}
