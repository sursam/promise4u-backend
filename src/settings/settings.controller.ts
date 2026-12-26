import { Body, Controller, Get, Patch, Req, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { siteSettingsImageMulterConfig } from '../common/config/multer.config';
import { UpdateSiteSettingsDto } from './dto/site-settings.dto';
import { UpdateSocialSettingsDto } from './dto/social-settings.dto';
import { UpdateCounterSettingsDto } from './dto/counter-settings.dto';
import { SettingsService } from './settings.service';

@ApiTags('Settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('socials')
  @ApiOperation({ summary: 'Get social settings' })
  async getSocials() {
    return this.settings.getSocials();
  }

  @Patch('socials')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update social settings' })
  async updateSocials(@Req() req: any, @Body() dto: UpdateSocialSettingsDto) {
    await this.settings.authorize(req.user, 'edit');
    return this.settings.updateSocials(dto);
  }

  @Get('counters')
  @ApiOperation({ summary: 'Get counter settings' })
  async getCounters() {
    return this.settings.getCounters();
  }

  @Patch('counters')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update counter settings' })
  async updateCounters(@Req() req: any, @Body() dto: UpdateCounterSettingsDto) {
    await this.settings.authorize(req.user, 'edit', 'counter-settings');
    return this.settings.updateCounters(dto);
  }

  @Get('site-settings')
  @ApiOperation({ summary: 'Get site settings' })
  async getSiteSettings() {
    return this.settings.getSiteSettings();
  }

  @Patch('site-settings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'siteLogo', maxCount: 1 },
        { name: 'footerLogo', maxCount: 1 },
        { name: 'defaultBanner', maxCount: 1 },
      ],
      siteSettingsImageMulterConfig,
    ),
  )
  @ApiOperation({ summary: 'Update site settings' })
  async updateSiteSettings(
    @Req() req: any,
    @Body() dto: UpdateSiteSettingsDto,
    @UploadedFiles()
    files?: { siteLogo?: Express.Multer.File[]; footerLogo?: Express.Multer.File[]; defaultBanner?: Express.Multer.File[] },
  ) {
    await this.settings.authorize(req.user, 'edit', 'site-settings');
    return this.settings.updateSiteSettings(
      dto,
      files?.siteLogo?.[0],
      files?.footerLogo?.[0],
      files?.defaultBanner?.[0],
    );
  }
}
