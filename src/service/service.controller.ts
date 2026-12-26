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
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { serviceImageMulterConfig } from '../common/config/multer.config';
import {
  CreateServiceDto,
  ListServicesDto,
  UpdateServiceDto,
  UpdateServiceStatusDto,
} from './dto/service.dto';
import { ServiceService } from './service.service';

type AuthenticatedRequest = Request & {
  user: { id: bigint; status: number };
};

type UploadedServiceFiles = {
  featureImage?: Express.Multer.File[];
  serviceBanner?: Express.Multer.File[];
  serviceBannerImage?: Express.Multer.File[];
};

@ApiTags('Services')
@Controller('services')
export class ServiceController {
  constructor(private readonly serviceService: ServiceService) {}

  @Get()
  @ApiOperation({ summary: 'List, search, filter, sort, and paginate services' })
  @ApiResponse({ status: 200, description: 'Services fetched successfully' })
  async list(
    @Req() req: Request & { user?: { id: bigint; status: number } },
    @Query() query: ListServicesDto,
  ) {
    if (req?.user) await this.serviceService.authorize(req.user, 'view');
    return this.serviceService.list(query);
  }

  @Get('public/:slug')
  async publicService(@Param('slug') slug: string) {
    return this.serviceService.getPublic(slug);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one service' })
  async getOne(
    @Req() req: Request & { user?: { id: bigint; status: number } },
    @Param('id') id: string,
  ) {
    if (req?.user) await this.serviceService.authorize(req.user, 'view');
    return this.serviceService.getOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'featureImage', maxCount: 1 },
        { name: 'serviceBanner', maxCount: 1 },
        { name: 'serviceBannerImage', maxCount: 1 },
      ],
      serviceImageMulterConfig,
    ),
  )
  @ApiOperation({ summary: 'Create a service' })
  @ApiResponse({ status: 201, description: 'Service created successfully' })
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateServiceDto,
    @UploadedFiles() files?: UploadedServiceFiles,
  ) {
    await this.serviceService.authorize(req.user, 'add');
    const featureImage = files?.featureImage?.[0];
    const serviceBanner = files?.serviceBanner?.[0] || files?.serviceBannerImage?.[0];
    return this.serviceService.create(dto, { featureImage, serviceBanner });
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate or deactivate a service' })
  async updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateServiceStatusDto,
  ) {
    await this.serviceService.authorize(req.user, 'edit');
    return this.serviceService.updateStatus(id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'featureImage', maxCount: 1 },
        { name: 'serviceBanner', maxCount: 1 },
        { name: 'serviceBannerImage', maxCount: 1 },
      ],
      serviceImageMulterConfig,
    ),
  )
  @ApiOperation({ summary: 'Update a service' })
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateServiceDto,
    @UploadedFiles() files?: UploadedServiceFiles,
  ) {
    await this.serviceService.authorize(req.user, 'edit');
    const featureImage = files?.featureImage?.[0];
    const serviceBanner = files?.serviceBanner?.[0] || files?.serviceBannerImage?.[0];
    return this.serviceService.update(id, dto, { featureImage, serviceBanner });
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a service' })
  async delete(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.serviceService.authorize(req.user, 'delete');
    return this.serviceService.delete(id);
  }
}

