import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CustomFieldStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateCustomFieldGroupDto,
  ListCustomFieldGroupsDto,
  UpdateCustomFieldGroupDto,
} from './dto/custom-field.dto';

@Injectable()
export class CustomFieldGroupService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListCustomFieldGroupsDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const pageId = query.pageId ? this.parseId(query.pageId, 'Page') : undefined;
    const search = query.search?.trim();
    const where: Prisma.CustomFieldGroupWhereInput = {
      deletedAt: null,
      ...(pageId ? { pageId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { page: { title: { contains: search } } },
            ],
          }
        : {}),
    };
    const [groups, total] = await this.prisma.$transaction([
      this.prisma.customFieldGroup.findMany({
        where,
        include: {
          page: { select: { id: true, title: true, slug: true } },
          _count: { select: { fields: true } },
        },
        orderBy: [{ page: { title: 'asc' } }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.customFieldGroup.count({ where }),
    ]);
    return {
      status: 200,
      groups,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async options(pageIds: string[] = []) {
    const ids = pageIds.map((id) => this.parseId(id, 'Page'));
    const groups = await this.prisma.customFieldGroup.findMany({
      where: {
        deletedAt: null,
        status: CustomFieldStatus.active,
        ...(ids.length ? { pageId: { in: ids } } : {}),
      },
      include: { page: { select: { id: true, title: true, slug: true } } },
      orderBy: [{ page: { title: 'asc' } }, { sortOrder: 'asc' }, { name: 'asc' }],
      take: 500,
    });
    return { status: 200, groups };
  }

  async getOne(id: string) {
    return { status: 200, group: await this.findGroup(id) };
  }

  async create(dto: CreateCustomFieldGroupDto) {
    const pageId = this.parseId(dto.pageId, 'Page');
    await this.ensurePage(pageId);
    await this.ensureUniqueName(pageId, dto.name);
    try {
      const group = await this.prisma.customFieldGroup.create({
        data: {
          pageId,
          name: dto.name.trim(),
          status: dto.status || CustomFieldStatus.active,
          sortOrder: dto.sortOrder ?? 0,
        },
        include: { page: { select: { id: true, title: true, slug: true } } },
      });
      return { status: 201, message: 'Custom field group created successfully', group };
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async update(id: string, dto: UpdateCustomFieldGroupDto) {
    const current = await this.findGroup(id);
    const nextPageId = dto.pageId ? this.parseId(dto.pageId, 'Page') : current.pageId;
    if (nextPageId !== current.pageId && current._count.fields > 0) {
      throw new ConflictException('Move or remove the assigned fields before changing the group page');
    }
    await this.ensurePage(nextPageId);
    await this.ensureUniqueName(nextPageId, dto.name ?? current.name, current.id);
    try {
      const group = await this.prisma.customFieldGroup.update({
        where: { id: current.id },
        data: {
          ...(dto.pageId !== undefined ? { pageId: nextPageId } : {}),
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        },
        include: { page: { select: { id: true, title: true, slug: true } } },
      });
      return { status: 200, message: 'Custom field group updated successfully', group };
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async updateStatus(id: string, status: CustomFieldStatus) {
    const current = await this.findGroup(id);
    const group = await this.prisma.customFieldGroup.update({
      where: { id: current.id },
      data: { status },
    });
    return { status: 200, message: `Custom field group marked as ${status}`, group };
  }

  async delete(id: string) {
    const current = await this.findGroup(id);
    if (current._count.fields > 0) {
      throw new ConflictException(`This group contains ${current._count.fields} assigned field(s)`);
    }
    await this.prisma.customFieldGroup.update({
      where: { id: current.id },
      data: { deletedAt: new Date() },
    });
    return { status: 200, message: 'Custom field group deleted successfully' };
  }

  private async findGroup(id: string) {
    const group = await this.prisma.customFieldGroup.findUnique({
      where: { id: this.parseId(id, 'Custom field group') },
      include: {
        page: { select: { id: true, title: true, slug: true } },
        _count: { select: { fields: true } },
      },
    });
    if (!group || group.deletedAt) throw new NotFoundException('Custom field group not found');
    return group;
  }

  private async ensurePage(pageId: bigint) {
    const page = await this.prisma.page.findFirst({ where: { id: pageId, deletedAt: null } });
    if (!page) throw new BadRequestException('Selected page does not exist');
  }

  private async ensureUniqueName(pageId: bigint, name: string, excludeId?: bigint) {
    const existing = await this.prisma.customFieldGroup.findFirst({
      where: {
        pageId,
        name: name.trim(),
        deletedAt: null,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (existing) throw new ConflictException('A group with this name already exists for the selected page');
  }

  private parseId(id: string, label: string) {
    if (!/^[1-9]\d*$/.test(id)) throw new BadRequestException(`${label} id must be a positive integer`);
    return BigInt(id);
  }

  private handlePrismaError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('A group with this name already exists for the selected page');
    }
    throw error;
  }
}
