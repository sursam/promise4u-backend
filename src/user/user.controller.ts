import { Body, Controller, Delete, Get, Param, Post, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { UseGuards } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { UserDto } from './dto/user.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerConfig } from '../common/config/multer.config';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @SkipThrottle()
  @Get('role-options')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'User Role Options' })
  @ApiResponse({ status: 200, description: 'Successfully fetched' })
  async roleOptions() {
    return this.userService.roleOptions();
  }

  @SkipThrottle()
  @Get('get-user/:id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'User Details' })
  @ApiResponse({ status: 200, description: 'Successfully fetched' })
  async getUser(@Param('id') id: string) {
    return this.userService.getUser(id);
  }

  @SkipThrottle()
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Current User Profile' })
  @ApiResponse({ status: 200, description: 'Successfully fetched' })
  async getProfile(@Req() req: any) {
    return this.userService.getUser(String(req.user.id));
  }

  @SkipThrottle()
  @Post('profile')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('photo', multerConfig))
  @ApiOperation({ summary: 'Update Current User Profile' })
  @ApiResponse({ status: 200, description: 'Successfully updated' })
  async updateProfile(
    @Req() req: any,
    @Body() profileDto: any,
    @UploadedFile() photo?: Express.Multer.File,
  ) {
    return this.userService.updateProfile(String(req.user.id), profileDto, photo);
  }

  @SkipThrottle()
  @Post('list-user')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'User List' })
  @ApiResponse({ status: 200, description: 'Successfully fetched' })
  async userList(@Body() userDto: UserDto) {
    return this.userService.userList(userDto);
  }

  @SkipThrottle()
  @Post('alter-user')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('photo', multerConfig))
  @ApiOperation({ summary: 'Create User' })
  @ApiResponse({ status: 200, description: 'Successfully saved' })
  async alterUser(
    @Body() createUserDto: CreateUserDto,
    @UploadedFile() photo?: Express.Multer.File,
  ) {
    return this.userService.alterUser(createUserDto, photo);
  }

  @SkipThrottle()
  @Delete('delete-user/:id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Delete User' })
  @ApiResponse({ status: 200, description: 'Successfully deleted' })
  async deleteUser(@Param('id') id: string) {
    return this.userService.deleteUser(id);
  }
}
