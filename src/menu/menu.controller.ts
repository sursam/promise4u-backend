import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { MenuService } from './menu.service';
import { SaveMenuDto } from './menu.dto';

@Controller('menu')
@UseGuards(JwtAuthGuard)
export class MenuController {
  constructor(private readonly menus: MenuService) {}

  @Get()
  async list(@Req() req: any) {
    await this.menus.authorize(req.user, 'view');
    return this.menus.list();
  }

  @Post('save')
  async save(@Req() req: any, @Body() dto: SaveMenuDto) {
    await this.menus.authorize(req.user, dto.id ? 'edit' : 'add');
    return this.menus.save(dto);
  }

  @Delete(':id')
  async delete(@Req() req: any, @Param('id') id: string) {
    await this.menus.authorize(req.user, 'delete');
    return this.menus.delete(id);
  }
}
