import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { pageContentMulterConfig } from '../common/config/multer.config';
import {
  CreatePageDto,
  ListPagesDto,
  UpdatePageDto,
  UpdatePageStatusDto,
} from './dto/page.dto';
import { PageService } from './page.service';
import { SavePlanDto } from './dto/plan.dto';

type AuthenticatedRequest = Request & {
  user: { id: bigint; status: number };
};

@ApiTags('Pages')
@Controller('pages')
export class PageController {
  constructor(private readonly pageService: PageService) {}

  @Get('public/:slug')
  @ApiOperation({ summary: 'Get published page content and custom fields for public website' })
  async getPublicPage(@Param('slug') slug: string) {
    return this.pageService.getPublicPage(slug);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List, search, filter, sort, and paginate pages' })
  @ApiResponse({ status: 200, description: 'Pages fetched successfully' })
  async list(@Req() req: AuthenticatedRequest, @Query() query: ListPagesDto) {
    await this.pageService.authorize(req.user, 'view');
    return this.pageService.list(query);
  }

  @Get('care-plans')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getCarePlans(@Req() req: AuthenticatedRequest) {
    await this.pageService.authorize(req.user, 'view', 'plans-management');
    return this.pageService.getCarePlans();
  }

  @Patch('care-plans')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(AnyFilesInterceptor(pageContentMulterConfig))
  async updateCarePlans(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdatePageDto,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    await this.pageService.authorize(req.user, 'edit', 'plans-management');
    return this.pageService.updateCarePlans(dto, files);
  }

  @Get('care-plans/cards')
  @UseGuards(JwtAuthGuard)
  async listPlans(@Req() req: AuthenticatedRequest) {
    await this.pageService.authorize(req.user, 'view', 'plans-management');
    return this.pageService.listCarePlanCards();
  }

  @Get('care-plans/cards/:id')
  @UseGuards(JwtAuthGuard)
  async getPlan(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.pageService.authorize(req.user, 'view', 'plans-management');
    return this.pageService.getCarePlanCard(id);
  }

  @Post('care-plans/cards')
  @UseGuards(JwtAuthGuard)
  async addPlan(@Req() req: AuthenticatedRequest, @Body() dto: SavePlanDto) {
    await this.pageService.authorize(req.user, 'add', 'plans-management');
    return this.pageService.saveCarePlanCard(dto);
  }

  @Patch('care-plans/cards/:id')
  @UseGuards(JwtAuthGuard)
  async editPlan(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() dto: SavePlanDto) {
    await this.pageService.authorize(req.user, 'edit', 'plans-management');
    return this.pageService.saveCarePlanCard(dto, id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get one page' })
  async getOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.pageService.authorize(req.user, 'view');
    return this.pageService.getOne(id);
  }

  @Get(':id/custom-fields')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get active custom fields and saved values for a page' })
  async getCustomFields(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.pageService.authorize(req.user, 'view');
    return this.pageService.getCustomFields(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(AnyFilesInterceptor(pageContentMulterConfig))
  @ApiOperation({ summary: 'Create a page' })
  @ApiResponse({ status: 201, description: 'Page created successfully' })
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreatePageDto,
    @UploadedFiles()
    files: Express.Multer.File[] = [],
  ) {
    await this.pageService.authorize(req.user, 'add');
    return this.pageService.create(dto, files);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish, unpublish, or move a page to draft' })
  async updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdatePageStatusDto,
  ) {
    await this.pageService.authorize(req.user, 'edit');
    return this.pageService.updateStatus(id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(AnyFilesInterceptor(pageContentMulterConfig))
  @ApiOperation({ summary: 'Update a page' })
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdatePageDto,
    @UploadedFiles()
    files: Express.Multer.File[] = [],
  ) {
    await this.pageService.authorize(req.user, 'edit');
    return this.pageService.update(id, dto, files);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a page' })
  async delete(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.pageService.authorize(req.user, 'delete');
    return this.pageService.delete(id);
  }
}
