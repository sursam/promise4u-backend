import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import {
  CreateFrontendMenuDto,
  ListFrontendMenusDto,
  ReorderFrontendMenusDto,
  UpdateFrontendMenuDto,
  UpdateFrontendMenuStatusDto,
} from './dto/frontend-menu.dto';
import { FrontendMenuService } from './frontend-menu.service';

type AuthenticatedRequest = Request & { user: { id: bigint; status: number } };

@ApiTags('Frontend Menus')
@Controller('frontend-menus')
export class FrontendMenuController {
  constructor(private readonly frontendMenus: FrontendMenuService) {}

  @Get('public')
  @ApiOperation({ summary: 'Get the active frontend navigation tree' })
  publicMenu() {
    return this.frontendMenus.publicMenu();
  }

  @Get('page-options')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async pageOptions(@Req() req: AuthenticatedRequest) {
    await this.frontendMenus.authorize(req.user, 'view');
    return this.frontendMenus.pageOptions();
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async list(@Req() req: AuthenticatedRequest, @Query() query: ListFrontendMenusDto) {
    await this.frontendMenus.authorize(req.user, 'view');
    return this.frontendMenus.list(query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.frontendMenus.authorize(req.user, 'view');
    return this.frontendMenus.getOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async create(@Req() req: AuthenticatedRequest, @Body() dto: CreateFrontendMenuDto) {
    await this.frontendMenus.authorize(req.user, 'add');
    return this.frontendMenus.create(dto);
  }

  @Patch('reorder')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async reorder(@Req() req: AuthenticatedRequest, @Body() dto: ReorderFrontendMenusDto) {
    await this.frontendMenus.authorize(req.user, 'edit');
    return this.frontendMenus.reorder(dto);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateFrontendMenuStatusDto,
  ) {
    await this.frontendMenus.authorize(req.user, 'edit');
    return this.frontendMenus.updateStatus(id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateFrontendMenuDto,
  ) {
    await this.frontendMenus.authorize(req.user, 'edit');
    return this.frontendMenus.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async delete(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.frontendMenus.authorize(req.user, 'delete');
    return this.frontendMenus.delete(id);
  }
}
