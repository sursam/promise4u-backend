import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { partnerLogoMulterConfig } from '../common/config/multer.config';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { ContentManagementService } from './content-management.service';
import { CreateFaqDto, CreatePartnerDto, ListContentDto, UpdateFaqDto, UpdatePartnerDto } from './content-management.dto';

@Controller()
export class ContentManagementController {
  constructor(private readonly content: ContentManagementService) {}
  @Get('trusted-partners') partners(@Query() query: ListContentDto) { return this.content.partners(query); }
  @Post('trusted-partners/upload-logo') @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('logo', partnerLogoMulterConfig))
  uploadPartnerLogo(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Choose a logo image to upload');
    return { logo: `/uploads/page-images/${file.filename}` };
  }
  @Post('trusted-partners') @UseGuards(JwtAuthGuard) createPartner(@Body() dto: CreatePartnerDto) { return this.content.createPartner(dto); }
  @Patch('trusted-partners/:id') @UseGuards(JwtAuthGuard) updatePartner(@Param('id') id: string, @Body() dto: UpdatePartnerDto) { return this.content.updatePartner(id, dto); }
  @Delete('trusted-partners/:id') @UseGuards(JwtAuthGuard) deletePartner(@Param('id') id: string) { return this.content.deletePartner(id); }
  @Get('faqs') faqs(@Query() query: ListContentDto) { return this.content.faqs(query, query.service); }
  @Post('faqs') @UseGuards(JwtAuthGuard) createFaq(@Body() dto: CreateFaqDto) { return this.content.createFaq(dto); }
  @Patch('faqs/:id') @UseGuards(JwtAuthGuard) updateFaq(@Param('id') id: string, @Body() dto: UpdateFaqDto) { return this.content.updateFaq(id, dto); }
  @Delete('faqs/:id') @UseGuards(JwtAuthGuard) deleteFaq(@Param('id') id: string) { return this.content.deleteFaq(id); }
}
