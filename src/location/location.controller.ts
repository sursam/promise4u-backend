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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { locationImageMulterConfig } from '../common/config/multer.config';
import {
  CreateLocationDto,
  ListLocationsDto,
  UpdateLocationDto,
  UpdateLocationStatusDto,
} from './dto/location.dto';
import { LocationService } from './location.service';

type AuthenticatedRequest = Request & {
  user: { id: bigint; status: number };
};
type MaybeAuthenticatedRequest = Request & {
  user?: { id: bigint; status: number };
};

@ApiTags('Locations')
@Controller('locations')
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @Get()
  @ApiOperation({ summary: 'List, search, filter, sort, and paginate locations' })
  @ApiResponse({ status: 200, description: 'Locations fetched successfully' })
  async list(
    @Req() req: MaybeAuthenticatedRequest,
    @Query() query: ListLocationsDto,
  ) {
    if (req?.user) await this.locationService.authorize(req.user, 'view');
    return this.locationService.list(query);
  }

  @Get('countries')
  @ApiOperation({ summary: 'List active countries for location forms' })
  async countries(@Req() req: MaybeAuthenticatedRequest) {
    if (req?.user) await this.locationService.authorize(req.user, 'view');
    return this.locationService.countries();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one location' })
  async getOne(@Req() req: MaybeAuthenticatedRequest, @Param('id') id: string) {
    if (req?.user) await this.locationService.authorize(req.user, 'view');
    return this.locationService.getOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('featureImage', locationImageMulterConfig))
  @ApiOperation({ summary: 'Create a location' })
  @ApiResponse({ status: 201, description: 'Location created successfully' })
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateLocationDto,
    @UploadedFile() featureImage?: Express.Multer.File,
  ) {
    await this.locationService.authorize(req.user, 'add');
    return this.locationService.create(dto, featureImage);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate or deactivate a location' })
  async updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateLocationStatusDto,
  ) {
    await this.locationService.authorize(req.user, 'edit');
    return this.locationService.updateStatus(id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('featureImage', locationImageMulterConfig))
  @ApiOperation({ summary: 'Update a location' })
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateLocationDto,
    @UploadedFile() featureImage?: Express.Multer.File,
  ) {
    await this.locationService.authorize(req.user, 'edit');
    return this.locationService.update(id, dto, featureImage);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a location' })
  async delete(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.locationService.authorize(req.user, 'delete');
    return this.locationService.delete(id);
  }
}
