import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { SaveMenuDto } from './menu.dto';
import { menuActions, menuSubject } from './menu-actions';

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  async authorize(user: { id: bigint; status: number }, action: string) {
    if (user.status !== 1) throw new ForbiddenException();
    const roles = await this.prisma.userRole.findMany({ where: { userId: user.id }, include: { role: { include: { permissions: { include: { permission: true } } } } } });
    if (roles.some(({ role }) => role.isActive && role.name === 'Super Admin')) return;
    const menu = await this.prisma.menu.findUnique({ where: { slug: 'menu-management' } });
    const allowed = menu?.isActive && menuActions(menu).includes(action) && roles.some(({ role }) => role.isActive && role.permissions.some(({ permission }) => permission.subject === 'menu-management' && permission.action === action));
    if (!allowed) throw new ForbiddenException('You do not have permission to manage menus');
  }

  async list() {
    const menus = await this.prisma.menu.findMany({ orderBy: [{ order: 'asc' }, { name: 'asc' }] });
    return { status: 200, data: menus.map((menu) => ({ ...menu, id: String(menu.id), parentId: menu.parentId ? String(menu.parentId) : null, actions: menuActions(menu) })) };
  }

  async save(dto: SaveMenuDto) {
    if (!dto.name.trim()) throw new BadRequestException('Menu name is required');
    try {
      return await this.prisma.$transaction(async (tx) => {
        const id = dto.id ? BigInt(dto.id) : undefined;
        const current = id ? await tx.menu.findUnique({ where: { id } }) : null;
        if (id && !current) throw new NotFoundException('Menu not found');
        // Existing slugs are permission identifiers and must remain stable.
        if (current && current.slug !== dto.slug) throw new BadRequestException('An existing menu slug cannot be changed');
        if (current?.slug === 'menu-management' && (!dto.isActive || !dto.display || dto.link.replace(/^\//, '') !== 'settings/menus' || !['view', 'add', 'edit', 'delete'].every((a) => dto.actions.includes(a)))) {
          throw new BadRequestException('Menu Management must remain visible, active, and retain its management actions and link');
        }
        if (current?.slug === 'frontend-menu-management' && (!dto.isActive || !dto.display || dto.link.replace(/^\//, '') !== 'settings/frontend-menus' || !['view', 'add', 'edit', 'delete'].every((a) => dto.actions.includes(a)))) {
          throw new BadRequestException('Frontend Menu Management must remain visible, active, and retain its management actions and link');
        }
        const parentId = dto.parentId ? BigInt(dto.parentId) : null;
        let ancestor = parentId;
        const visited = new Set<string>();
        while (ancestor) {
          if (ancestor === id || visited.has(String(ancestor))) throw new BadRequestException('Menus cannot contain circular parent relationships');
          visited.add(String(ancestor));
          const parent = await tx.menu.findUnique({ where: { id: ancestor } });
          if (!parent) throw new BadRequestException('Parent menu not found');
          ancestor = parent.parentId;
        }
        const data = { name: dto.name.trim(), slug: dto.slug, parentId, link: dto.link, icon: dto.icon, order: dto.order, isActive: dto.isActive, display: dto.display, actions: dto.actions };
        const menu = id ? await tx.menu.update({ where: { id }, data }) : await tx.menu.create({ data });
        // Removing an available action also revokes its existing assignments.
        await tx.permission.deleteMany({ where: { subject: menuSubject(menu.slug), action: { notIn: dto.actions } } });
        return { status: 200, message: 'Menu saved successfully' };
      }, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new BadRequestException('A menu with this slug or name and link already exists');
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') throw new BadRequestException('Menus changed while saving. Please try again.');
      throw error;
    }
  }

  async delete(id: string) {
    if (!/^[1-9]\d*$/.test(id)) throw new BadRequestException('Invalid menu ID');
    return this.prisma.$transaction(async (tx) => {
      const menu = await tx.menu.findUnique({ where: { id: BigInt(id) } });
      if (!menu) throw new NotFoundException('Menu not found');
      if (['menu-management', 'frontend-menu-management'].includes(menu.slug)) throw new BadRequestException(`${menu.name} cannot be deleted`);
      if (await tx.menu.count({ where: { parentId: menu.id } })) throw new BadRequestException('Move or delete child menus first');
      await tx.permission.deleteMany({ where: { subject: menuSubject(menu.slug) } });
      await tx.menu.delete({ where: { id: menu.id } });
      return { status: 200, message: 'Menu deleted successfully' };
    }, { isolationLevel: 'Serializable' });
  }
}
