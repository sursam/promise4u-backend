import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CustomFieldStatus } from '@prisma/client';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { CustomFieldGroupService } from './custom-field-group.service';
import { CustomFieldService } from './custom-field.service';
import {
  CreateCustomFieldGroupDto,
  ListCustomFieldGroupsDto,
  UpdateCustomFieldGroupDto,
  UpdateCustomFieldStatusDto,
} from './dto/custom-field.dto';

type AuthenticatedRequest = Request & { user: { id: bigint; status: number } };

@ApiTags('Custom Field Groups')
@Controller('custom-field-groups')
@UseGuards(JwtAuthGuard)
export class CustomFieldGroupController {
  constructor(
    private readonly groups: CustomFieldGroupService,
    private readonly customFields: CustomFieldService,
  ) {}

  @Get()
  async list(@Req() req: AuthenticatedRequest, @Query() query: ListCustomFieldGroupsDto) {
    await this.customFields.authorize(req.user, 'view');
    return this.groups.list(query);
  }

  @Get('options')
  @ApiOperation({ summary: 'List active custom field groups for field assignment' })
  async options(@Req() req: AuthenticatedRequest, @Query('pageId') pageId: string | string[] | undefined) {
    await this.customFields.authorize(req.user, 'view');
    return this.groups.options(pageId ? (Array.isArray(pageId) ? pageId : [pageId]) : []);
  }

  @Get(':id')
  async getOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.customFields.authorize(req.user, 'view');
    return this.groups.getOne(id);
  }

  @Post()
  async create(@Req() req: AuthenticatedRequest, @Body() dto: CreateCustomFieldGroupDto) {
    await this.customFields.authorize(req.user, 'add');
    return this.groups.create(dto);
  }

  @Patch(':id/status')
  async updateStatus(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() dto: UpdateCustomFieldStatusDto) {
    await this.customFields.authorize(req.user, 'edit');
    return this.groups.updateStatus(id, dto.status as CustomFieldStatus);
  }

  @Patch(':id')
  async update(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() dto: UpdateCustomFieldGroupDto) {
    await this.customFields.authorize(req.user, 'edit');
    return this.groups.update(id, dto);
  }

  @Delete(':id')
  async delete(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.customFields.authorize(req.user, 'delete');
    return this.groups.delete(id);
  }
}
