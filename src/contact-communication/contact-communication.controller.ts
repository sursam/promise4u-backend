import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { ContactCommunicationService } from './contact-communication.service';
import { CreateContactSubmissionDto, CreateServiceEnquiryDto, ListContactSubmissionsDto, ListServiceEnquiriesDto, UpdateContactSubmissionStatusDto } from './dto/contact-communication.dto';

type AuthenticatedRequest = Request & { user: { id: bigint; status: number } };

@ApiTags('Contact Communications')
@Controller('contact/communications')
export class ContactCommunicationController {
  constructor(private readonly service: ContactCommunicationService) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Submit the public contact form' })
  create(@Body() dto: CreateContactSubmissionDto) { return this.service.create(dto); }

  @Post('service-enquiries')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Submit an enquiry for a selected service' })
  createServiceEnquiry(@Body() dto: CreateServiceEnquiryDto) {
    return this.service.createServiceEnquiry(dto);
  }

  @Get('service-enquiries')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async listServiceEnquiries(@Req() req: AuthenticatedRequest, @Query() query: ListServiceEnquiriesDto) {
    await this.service.authorize(req.user, 'view');
    return this.service.listServiceEnquiries(query);
  }

  @Get('service-enquiries/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getServiceEnquiry(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.service.authorize(req.user, 'view');
    return this.service.getServiceEnquiry(id);
  }

  @Patch('service-enquiries/:id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async updateServiceEnquiryStatus(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() dto: UpdateContactSubmissionStatusDto) {
    await this.service.authorize(req.user, 'edit');
    return this.service.updateServiceEnquiryStatus(id, dto);
  }

  @Delete('service-enquiries/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async deleteServiceEnquiry(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.service.authorize(req.user, 'delete');
    return this.service.deleteServiceEnquiry(id);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async list(@Req() req: AuthenticatedRequest, @Query() query: ListContactSubmissionsDto) {
    await this.service.authorize(req.user, 'view');
    return this.service.list(query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.service.authorize(req.user, 'view');
    return this.service.getOne(id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async updateStatus(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() dto: UpdateContactSubmissionStatusDto) {
    await this.service.authorize(req.user, 'edit');
    return this.service.updateStatus(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async delete(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.service.authorize(req.user, 'delete');
    return this.service.delete(id);
  }
}
