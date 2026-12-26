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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import {
  CreateTestimonialDto,
  ListTestimonialsDto,
  UpdateTestimonialDto,
  UpdateTestimonialStatusDto,
} from './dto/testimonial.dto';
import { TestimonialService } from './testimonial.service';

type AuthenticatedRequest = Request & {
  user: { id: bigint; status: number };
};
type MaybeAuthenticatedRequest = Request & {
  user?: { id: bigint; status: number };
};

@ApiTags('Testimonials')
@Controller('testimonials')
export class TestimonialController {
  constructor(private readonly testimonialService: TestimonialService) {}

  @Get()
  @ApiOperation({
    summary: 'List, search, filter, sort, and paginate testimonials',
  })
  @ApiResponse({
    status: 200,
    description: 'Testimonials fetched successfully',
  })
  async list(
    @Req() req: MaybeAuthenticatedRequest,
    @Query() query: ListTestimonialsDto,
  ) {
    if (req?.user) await this.testimonialService.authorize(req.user, 'view');
    return this.testimonialService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one testimonial' })
  async getOne(
    @Req() req: MaybeAuthenticatedRequest,
    @Param('id') id: string,
  ) {
    if (req?.user) await this.testimonialService.authorize(req.user, 'view');
    return this.testimonialService.getOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a testimonial' })
  @ApiResponse({ status: 201, description: 'Testimonial created successfully' })
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateTestimonialDto,
  ) {
    await this.testimonialService.authorize(req.user, 'add');
    return this.testimonialService.create(dto);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate or deactivate a testimonial' })
  async updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateTestimonialStatusDto,
  ) {
    await this.testimonialService.authorize(req.user, 'edit');
    return this.testimonialService.updateStatus(id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a testimonial' })
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateTestimonialDto,
  ) {
    await this.testimonialService.authorize(req.user, 'edit');
    return this.testimonialService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a testimonial' })
  async delete(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    await this.testimonialService.authorize(req.user, 'delete');
    return this.testimonialService.delete(id);
  }
}
