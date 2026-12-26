import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { menuActions, menuSubject, canonicalPermissionKey } from '../menu/menu-actions';
import { ListRoleDto, SaveRoleDto, UpdateRolePermissionsDto, UpdateRoleStatusDto } from './dto/role.dto';

const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const titleCase = (value: string) => value.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());

@Injectable()
export class RoleService {
  constructor(private prisma: PrismaService) {}

  private mapRole(role: any) {
    return {
      id: role.id,
      roleName: role.name,
      name: role.name,
      roleSlug: slugify(role.name),
      slug: slugify(role.name),
      rolePrefix: role.rolePrefix || '',
      description: role.description || '',
      status: role.isActive,
      isActive: role.isActive,
      level: role.users?._count || role._count?.users || 0,
      isSystem: role.isSystem,
    };
  }

  private async getRoleBySlug(slug: string) {
    const roles = await this.prisma.role.findMany({
      include: { _count: { select: { users: true } } },
    });
    const role = roles.find((item) => slugify(item.name) === slug);
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async listRoles(dto: ListRoleDto) {
    const roles = await this.prisma.role.findMany({
      where: {
        ...(dto.searchText ? { name: { contains: dto.searchText.trim() } } : {}),
        ...(dto.status === 'active' ? { isActive: true } : {}),
        ...(dto.status === 'inactive' ? { isActive: false } : {}),
      },
      include: { _count: { select: { users: true } } },
      orderBy: { name: 'asc' },
    });
    return { status: 200, data: roles.map((role) => this.mapRole(role)) };
  }

  async saveRole(dto: SaveRoleDto) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Role name is required');

    const duplicate = await this.prisma.role.findFirst({
      where: { name, ...(dto.id ? { id: { not: Number(dto.id) } } : {}) },
    });
    if (duplicate) throw new BadRequestException('Role already exists');

    const role = dto.id
      ? await this.prisma.role.update({
        where: { id: Number(dto.id) },
        data: {
          name,
          rolePrefix: dto.rolePrefix?.trim() || null,
          description: dto.description?.trim() || null,
          isActive: dto.isActive ?? true,
        },
        include: { _count: { select: { users: true } } },
      })
      : await this.prisma.role.create({
        data: {
          name,
          rolePrefix: dto.rolePrefix?.trim() || null,
          description: dto.description?.trim() || null,
          isSystem: false,
          isActive: dto.isActive ?? true,
        },
        include: { _count: { select: { users: true } } },
      });

    return { status: 200, message: 'Role saved successfully', data: this.mapRole(role) };
  }

  async roleDetails(slug: string) {
    const role = await this.getRoleBySlug(slug);
    return { status: 200, data: this.mapRole(role) };
  }

  async updateStatus(dto: UpdateRoleStatusDto) {
    const role = await this.getRoleBySlug(dto.slug);
    await this.prisma.role.update({ where: { id: role.id }, data: { isActive: dto.isActive } });
    return { status: 200, message: 'Role status updated successfully' };
  }

  async deleteRole(slug: string) {
    const role = await this.getRoleBySlug(slug);
    if (role.isSystem) throw new BadRequestException('System role cannot be deleted');
    await this.prisma.role.delete({ where: { id: role.id } });
    return { status: 200, message: 'Role deleted successfully' };
  }

  async menuPermissions() {
    const menus = await this.prisma.menu.findMany({
      where: { isActive: true },
      orderBy: [{ parentId: 'asc' }, { order: 'asc' }],
      select: { id: true, parentId: true, name: true, slug: true, link: true, icon: true, order: true, actions: true },
    });
    const byParent = new Map<string, any[]>();
    const hasCmsPages = menus.some(menu => menu.slug === 'pages');
    menus.filter(menu => !(hasCmsPages && menu.slug === 'page-management')).forEach((menu) => {
      const key = menu.parentId?.toString() || 'root';
      byParent.set(key, [...(byParent.get(key) || []), menu]);
    });
    const build = (parentId: string) => (byParent.get(parentId) || []).map((menu) => {
      const childMenus = build(menu.id.toString());
      const availableActions = menuActions(menu);
      const subject = menuSubject(menu.slug);

      return {
        id: menu.id.toString(),
        name: menu.name,
        slug: menu.slug,
        permissions: availableActions.map((action) => ({
          key: `${action}:${subject}`,
          action,
          name: titleCase(action),
        })),
        menus: childMenus,
      };
    });
    return { status: 200, data: build('root') };
  }

  async rolePermissions(roleId: string) {
    const role = await this.prisma.role.findUnique({
      where: { id: Number(roleId) },
      include: { permissions: { include: { permission: true } } },
    });
    if (!role) throw new NotFoundException('Role not found');
    return {
      status: 200,
      data: [...new Set(role.permissions.map((item) => canonicalPermissionKey(`${item.permission.action}:${item.permission.subject}`)))],
    };
  }

  async updatePermissions(dto: UpdateRolePermissionsDto) {
    const roleId = Number(dto.roleId);
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role not found');

    const permissionIds: number[] = [];
    const availableMenus = await this.prisma.menu.findMany({ where: { isActive: true } });
    const allowedKeys = new Set(availableMenus.flatMap((menu) => menuActions(menu).map((action) => `${action}:${menuSubject(menu.slug)}`)));
    for (const key of new Set((dto.permissionKeys || []).map(canonicalPermissionKey))) {
      const [action, subject] = key.split(':');
      if (!action || !subject) continue;
      if (!allowedKeys.has(key)) continue;
      const permission = await this.prisma.permission.upsert({
        where: { action_subject: { action, subject } },
        update: {},
        create: { action, subject, description: `${titleCase(action)} ${subject}` },
      });
      permissionIds.push(permission.id);
    }

    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId } }),
      ...(permissionIds.length ? [
        this.prisma.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
          skipDuplicates: true,
        }),
      ] : []),
    ]);

    return { status: 200, message: 'Role permissions updated successfully' };
  }
}
