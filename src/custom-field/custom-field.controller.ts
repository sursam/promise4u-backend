import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import {
  CreateCustomFieldDto,
  ListCustomFieldsDto,
  PageOptionsDto,
  UpdateCustomFieldDto,
  UpdateCustomFieldStatusDto,
} from './dto/custom-field.dto';
import { CustomFieldService } from './custom-field.service';

type AuthenticatedRequest = Request & { user: { id: bigint; status: number } };

@ApiTags('Custom Fields')
@Controller('custom-fields')
@UseGuards(JwtAuthGuard)
export class CustomFieldController {
  constructor(private readonly customFieldService: CustomFieldService) {}

  @Get()
  @ApiOperation({ summary: 'List, search, filter, sort, and paginate custom fields' })
  async list(@Req() req: AuthenticatedRequest, @Query() query: ListCustomFieldsDto) {
    await this.customFieldService.authorize(req.user, 'view');
    return this.customFieldService.list(query);
  }

  @Get('page-options')
  @ApiOperation({ summary: 'Search active pages for field assignment' })
  async pageOptions(@Req() req: AuthenticatedRequest, @Query() query: PageOptionsDto) {
    await this.customFieldService.authorize(req.user, 'view');
    return this.customFieldService.pageOptions(query);
  }

  @Get(':id')
  async getOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.customFieldService.authorize(req.user, 'view');
    return this.customFieldService.getOne(id);
  }

  @Post()
  async create(@Req() req: AuthenticatedRequest, @Body() dto: CreateCustomFieldDto) {
    await this.customFieldService.authorize(req.user, 'add');
    return this.customFieldService.create(dto);
  }

  @Patch(':id/status')
  async updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateCustomFieldStatusDto,
  ) {
    await this.customFieldService.authorize(req.user, 'edit');
    return this.customFieldService.updateStatus(id, dto);
  }

  @Patch(':id')
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateCustomFieldDto,
  ) {
    await this.customFieldService.authorize(req.user, 'edit');
    return this.customFieldService.update(id, dto);
  }

  @Delete(':id')
  async delete(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.customFieldService.authorize(req.user, 'delete');
    return this.customFieldService.delete(id);
  }
}
