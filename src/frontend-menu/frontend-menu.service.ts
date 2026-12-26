import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FrontendMenuStatus,
  FrontendMenuType,
  PageStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { menuActions } from '../menu/menu-actions';
import {
  CreateFrontendMenuDto,
  ListFrontendMenusDto,
  ReorderFrontendMenusDto,
  UpdateFrontendMenuDto,
  UpdateFrontendMenuStatusDto,
} from './dto/frontend-menu.dto';

const menuInclude = {
  page: { select: { id: true, uuid: true, title: true, slug: true, status: true } },
  parent: { select: { id: true, title: true } },
  _count: { select: { children: true } },
} as const;

@Injectable()
export class FrontendMenuService {
  constructor(private readonly prisma: PrismaService) {}

  async authorize(user: { id: bigint; status: number }, action: string) {
    if (user.status !== 1) throw new ForbiddenException();
    const roles = await this.prisma.userRole.findMany({
      where: { userId: user.id },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (roles.some(({ role }) => role.isActive && role.name === 'Super Admin')) return;
    const managementMenu = await this.prisma.menu.findUnique({ where: { slug: 'frontend-menu-management' } });
    const allowed = Boolean(
      managementMenu?.isActive &&
      menuActions(managementMenu).includes(action) &&
      roles.some(({ role }) =>
        role.isActive &&
        role.permissions.some(({ permission }) =>
          permission.subject === 'frontend-menu-management' && permission.action === action,
        ),
      ),
    );
    if (!allowed) throw new ForbiddenException('You do not have permission to manage frontend menus');
  }

  async list(query: ListFrontendMenusDto) {
    const search = query.search?.trim();
    const menus = await this.prisma.frontendMenu.findMany({
      where: search
        ? {
            OR: [
              { title: { contains: search } },
              { url: { contains: search } },
              { page: { title: { contains: search } } },
            ],
          }
        : undefined,
      include: menuInclude,
      orderBy: [{ parentId: 'asc' }, { sortOrder: 'asc' }, { title: 'asc' }],
    });
    return { status: 200, menus: menus.map((menu) => this.serialize(menu)) };
  }

  async getOne(id: string) {
    const menu = await this.findMenu(id);
    return { status: 200, menu: this.serialize(menu) };
  }

  async pageOptions() {
    const pages = await this.prisma.page.findMany({
      where: { deletedAt: null },
      select: { id: true, uuid: true, title: true, slug: true, status: true },
      orderBy: { title: 'asc' },
    });
    return {
      status: 200,
      pages: pages.map((page) => ({ ...page, id: String(page.id), url: this.pageUrl(page.slug) })),
    };
  }

  async publicMenu() {
    const menus = await this.prisma.frontendMenu.findMany({
      where: {
        status: FrontendMenuStatus.active,
        OR: [
          { type: FrontendMenuType.custom_url },
          { type: FrontendMenuType.page, page: { status: PageStatus.published, deletedAt: null } },
        ],
      },
      include: { page: { select: { slug: true } } },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
    const activeIds = new Set(menus.map(({ id }) => String(id)));
    const visibleIds = new Set(
      menus.filter((menu) => !menu.parentId).map(({ id }) => String(id)),
    );
    let changed = true;
    while (changed) {
      changed = false;
      for (const menu of menus) {
        const id = String(menu.id);
        const parentId = menu.parentId ? String(menu.parentId) : null;
        if (!visibleIds.has(id) && parentId && activeIds.has(parentId) && visibleIds.has(parentId)) {
          visibleIds.add(id);
          changed = true;
        }
      }
    }
    const items = menus.filter((menu) => visibleIds.has(String(menu.id))).map((menu) => ({
      id: String(menu.id),
      title: menu.title,
      url: menu.type === FrontendMenuType.page ? this.pageUrl(menu.page?.slug || '/') : menu.url || '#',
      target: menu.target,
      parentId: menu.parentId ? String(menu.parentId) : null,
      sortOrder: menu.sortOrder,
      children: [] as any[],
    }));
    const byId = new Map(items.map((item) => [item.id, item]));
    const roots: typeof items = [];
    for (const item of items) {
      const parent = item.parentId ? byId.get(item.parentId) : undefined;
      if (parent) parent.children.push(item);
      else roots.push(item);
    }
    return { status: 200, menus: roots };
  }

  create(dto: CreateFrontendMenuDto) {
    return this.save(null, dto, 201);
  }

  update(id: string, dto: UpdateFrontendMenuDto) {
    return this.save(this.parseId(id), dto, 200);
  }

  async updateStatus(id: string, dto: UpdateFrontendMenuStatusDto) {
    const menu = await this.findMenu(id);
    const updated = await this.prisma.frontendMenu.update({
      where: { id: menu.id },
      data: { status: dto.status },
      include: menuInclude,
    });
    return {
      status: 200,
      message: `Menu item ${dto.status === FrontendMenuStatus.active ? 'enabled' : 'disabled'} successfully`,
      menu: this.serialize(updated),
    };
  }

  async reorder(dto: ReorderFrontendMenusDto) {
    const allMenus = await this.prisma.frontendMenu.findMany({ select: { id: true, parentId: true } });
    const known = new Set(allMenus.map(({ id }) => String(id)));
    const parentById = new Map(allMenus.map(({ id, parentId }) => [String(id), parentId ? String(parentId) : null]));
    for (const item of dto.items) {
      if (!known.has(item.id)) throw new BadRequestException(`Menu item ${item.id} does not exist`);
      if (item.parentId && !known.has(item.parentId)) throw new BadRequestException(`Parent menu ${item.parentId} does not exist`);
      if (item.parentId === item.id) throw new BadRequestException('A menu item cannot be its own parent');
      parentById.set(item.id, item.parentId || null);
    }
    this.assertAcyclic(parentById);

    await this.prisma.$transaction(
      dto.items.map((item) =>
        this.prisma.frontendMenu.update({
          where: { id: BigInt(item.id) },
          data: { parentId: item.parentId ? BigInt(item.parentId) : null, sortOrder: item.sortOrder },
        }),
      ),
    );
    return { status: 200, message: 'Menu order saved successfully' };
  }

  async delete(id: string) {
    const menu = await this.findMenu(id);
    if (menu._count.children > 0) {
      throw new ConflictException('This menu item contains child menu items. Please move or delete the child items before deleting this menu item.');
    }
    await this.prisma.frontendMenu.delete({ where: { id: menu.id } });
    return { status: 200, message: 'Menu item deleted successfully' };
  }

  private async save(id: bigint | null, dto: CreateFrontendMenuDto, status: number) {
    const title = dto.title.trim();
    if (!title) throw new BadRequestException('Title is required');
    const pageId = dto.type === FrontendMenuType.page ? this.parseId(dto.pageId || '') : null;
    const url = dto.type === FrontendMenuType.custom_url ? dto.url?.trim() || null : null;
    const parentId = dto.parentId ? this.parseId(dto.parentId) : null;

    await this.validatePageAndParent(id, pageId, parentId);
    const data = {
      title,
      type: dto.type,
      pageId,
      url,
      parentId,
      target: dto.target,
      sortOrder: dto.sortOrder,
      status: dto.status,
    };
    const menu = id
      ? await this.prisma.frontendMenu.update({ where: { id }, data, include: menuInclude })
      : await this.prisma.frontendMenu.create({ data, include: menuInclude });
    return {
      status,
      message: `Menu item ${id ? 'updated' : 'created'} successfully`,
      menu: this.serialize(menu),
    };
  }

  private async validatePageAndParent(id: bigint | null, pageId: bigint | null, parentId: bigint | null) {
    if (pageId) {
      const page = await this.prisma.page.findFirst({ where: { id: pageId, deletedAt: null }, select: { id: true } });
      if (!page) throw new BadRequestException('Selected page does not exist');
    }
    if (!parentId) return;
    if (id && parentId === id) throw new BadRequestException('A menu item cannot be its own parent');
    const parents = await this.prisma.frontendMenu.findMany({ select: { id: true, parentId: true } });
    if (!parents.some((menu) => menu.id === parentId)) throw new BadRequestException('Parent menu does not exist');
    const parentById = new Map(parents.map((menu) => [String(menu.id), menu.parentId ? String(menu.parentId) : null]));
    if (id) parentById.set(String(id), String(parentId));
    this.assertAcyclic(parentById);
  }

  private assertAcyclic(parentById: Map<string, string | null>) {
    for (const id of parentById.keys()) {
      const visited = new Set<string>();
      let current: string | null | undefined = id;
      while (current) {
        if (visited.has(current)) throw new BadRequestException('Menus cannot contain circular parent relationships');
        visited.add(current);
        current = parentById.get(current);
      }
    }
  }

  private async findMenu(id: string) {
    const menu = await this.prisma.frontendMenu.findUnique({
      where: { id: this.parseId(id) },
      include: menuInclude,
    });
    if (!menu) throw new NotFoundException('Menu item not found');
    return menu;
  }

  private parseId(value: string) {
    if (!/^[1-9]\d*$/.test(value)) throw new BadRequestException('ID must be a positive integer');
    return BigInt(value);
  }

  private pageUrl(slug: string) {
    const clean = slug.trim().replace(/^\/+|\/+$/g, '');
    return clean && clean !== 'home' ? `/${clean}` : '/';
  }

  private serialize(menu: any) {
    return {
      ...menu,
      id: String(menu.id),
      pageId: menu.pageId ? String(menu.pageId) : null,
      parentId: menu.parentId ? String(menu.parentId) : null,
      resolvedUrl: menu.type === FrontendMenuType.page ? this.pageUrl(menu.page?.slug || '/') : menu.url,
      page: menu.page ? { ...menu.page, id: String(menu.page.id) } : null,
      parent: menu.parent ? { ...menu.parent, id: String(menu.parent.id) } : null,
      childCount: menu._count?.children || 0,
      _count: undefined,
    };
  }
}
