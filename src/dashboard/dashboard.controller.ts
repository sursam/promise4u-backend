import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { IsIn, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { DashboardService } from './dashboard.service';
export class DashboardQuery {
  @Type(() => Number) @IsInt() @IsIn([7, 30, 90]) days = 30;
}
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}
  @Get() get(@Req() req: any, @Query() query: DashboardQuery) { return this.dashboard.overview(req.user, query.days); }
}
