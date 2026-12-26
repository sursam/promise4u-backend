import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { ListRoleDto, RoleSlugDto, SaveRoleDto, UpdateRolePermissionsDto, UpdateRoleStatusDto } from './dto/role.dto';
import { RoleService } from './role.service';

@Controller('role')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @SkipThrottle()
  @Post('list')
  @UseGuards(JwtAuthGuard)
  listRoles(@Body() dto: ListRoleDto) {
    return this.roleService.listRoles(dto);
  }

  @SkipThrottle()
  @Post('save')
  @UseGuards(JwtAuthGuard)
  saveRole(@Body() dto: SaveRoleDto) {
    return this.roleService.saveRole(dto);
  }

  @SkipThrottle()
  @Post('details')
  @UseGuards(JwtAuthGuard)
  details(@Body() dto: RoleSlugDto) {
    return this.roleService.roleDetails(dto.slug);
  }

  @SkipThrottle()
  @Post('status')
  @UseGuards(JwtAuthGuard)
  status(@Body() dto: UpdateRoleStatusDto) {
    return this.roleService.updateStatus(dto);
  }

  @SkipThrottle()
  @Post('delete')
  @UseGuards(JwtAuthGuard)
  delete(@Body() dto: RoleSlugDto) {
    return this.roleService.deleteRole(dto.slug);
  }

  @SkipThrottle()
  @Get('menu-permissions')
  @UseGuards(JwtAuthGuard)
  menuPermissions() {
    return this.roleService.menuPermissions();
  }

  @SkipThrottle()
  @Get('permissions/:roleId')
  @UseGuards(JwtAuthGuard)
  rolePermissions(@Param('roleId') roleId: string) {
    return this.roleService.rolePermissions(roleId);
  }

  @SkipThrottle()
  @Post('permissions')
  @UseGuards(JwtAuthGuard)
  updatePermissions(@Body() dto: UpdateRolePermissionsDto) {
    return this.roleService.updatePermissions(dto);
  }
}
