import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CustomFieldStatus, CustomFieldType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { menuActions, menuSubject } from '../menu/menu-actions';
import {
  CreateCustomFieldDto,
  ListCustomFieldsDto,
  PageOptionsDto,
  UpdateCustomFieldDto,
  UpdateCustomFieldStatusDto,
} from './dto/custom-field.dto';

const optionTypes = new Set<CustomFieldType>([
  CustomFieldType.select,
  CustomFieldType.multi_select,
  CustomFieldType.radio,
]);

@Injectable()
export class CustomFieldService {
  constructor(private readonly prisma: PrismaService) {}

  async authorize(user: { id: bigint; status: number }, action: string) {
    if (user.status !== 1) throw new ForbiddenException();
    const roles = await this.prisma.userRole.findMany({
      where: { userId: user.id },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });
    if (roles.some(({ role }) => role.isActive && role.name === 'Super Admin')) return;
    const menu = await this.prisma.menu.findUnique({ where: { slug: 'custom-fields' } });
    const subject = menuSubject(menu?.slug || 'custom-fields');
    const allowed = menu?.isActive && menuActions(menu).includes(action) && roles.some(
      ({ role }) => role.isActive && role.permissions.some(
        ({ permission }) => permission.subject === subject && permission.action === action,
      ),
    );
    if (!allowed) throw new ForbiddenException('You do not have permission to manage custom fields');
  }

  async list(query: ListCustomFieldsDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const where: Prisma.CustomFieldWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(search ? { OR: [{ label: { contains: search } }, { name: { contains: search } }] } : {}),
    };
    const [customFields, total] = await this.prisma.$transaction([
      this.prisma.customField.findMany({
        where,
        include: { _count: { select: { pages: true, values: true } } },
        orderBy: { [query.sortBy || 'sortOrder']: query.sortOrderDirection || 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.customField.count({ where }),
    ]);
    return { status: 200, customFields, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async pageOptions(query: PageOptionsDto) {
    const search = query.search?.trim();
    const pages = await this.prisma.page.findMany({
      where: {
        deletedAt: null,
        ...(search ? { OR: [{ title: { contains: search } }, { slug: { contains: search } }] } : {}),
      },
      select: { id: true, title: true, slug: true },
      orderBy: { title: 'asc' },
      take: query.limit || 100,
    });
    return { status: 200, pages };
  }

  async getOne(id: string) {
    const customField = await this.findField(id, true);
    return { status: 200, customField: this.withPageIds(customField) };
  }

  async create(dto: CreateCustomFieldDto) {
    this.validateConfiguration(dto.type, dto.options, dto.repeaterFields);
    const assignments = await this.validateAssignments(
      dto.pageAssignments ?? (dto.pageIds || []).map((pageId) => ({ pageId })),
    );
    try {
      const customField = await this.prisma.customField.create({
        data: {
          label: dto.label.trim(),
          name: dto.name.trim(),
          type: dto.type,
          isRequired: dto.isRequired ?? false,
          status: dto.status || CustomFieldStatus.active,
          sortOrder: dto.sortOrder ?? 0,
          options: this.jsonValue(optionTypes.has(dto.type) ? dto.options : undefined),
          repeaterFields: this.jsonValue(dto.type === CustomFieldType.repeater ? dto.repeaterFields : undefined),
          pages: assignments.length ? { create: assignments } : undefined,
        },
        include: { pages: { select: { pageId: true, groupId: true } } },
      });
      return { status: 201, message: 'Custom field created successfully', customField: this.withPageIds(customField) };
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async update(id: string, dto: UpdateCustomFieldDto) {
    const current = await this.findField(id, true);
    const type = dto.type || current.type;
    const valueCount = await this.prisma.pageCustomFieldValue.count({ where: { customFieldId: current.id } });
    if (dto.type && dto.type !== current.type && valueCount > 0) {
      throw new ConflictException('Field type cannot be changed while saved page values exist');
    }
    const options = dto.options ?? (Array.isArray(current.options) ? current.options as any[] : undefined);
    const repeaterFields = dto.repeaterFields ?? (Array.isArray(current.repeaterFields) ? current.repeaterFields as any[] : undefined);
    this.validateConfiguration(type, options as any, repeaterFields as any);
    const hasAssignments = dto.pageAssignments !== undefined || dto.pageIds !== undefined;
    const assignments = hasAssignments
      ? await this.validateAssignments(
          dto.pageAssignments ?? (dto.pageIds || []).map((pageId) => ({ pageId })),
        )
      : undefined;

    try {
      const customField = await this.prisma.$transaction(async (tx) => {
        if (assignments !== undefined) {
          await tx.customFieldPage.deleteMany({ where: { customFieldId: current.id } });
          if (assignments.length) {
            await tx.customFieldPage.createMany({
              data: assignments.map((assignment) => ({ customFieldId: current.id, ...assignment })),
            });
          }
        }
        return tx.customField.update({
          where: { id: current.id },
          data: {
            ...(dto.label !== undefined ? { label: dto.label.trim() } : {}),
            ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
            ...(dto.type !== undefined ? { type } : {}),
            ...(dto.isRequired !== undefined ? { isRequired: dto.isRequired } : {}),
            ...(dto.status !== undefined ? { status: dto.status } : {}),
            ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
            ...(dto.options !== undefined || dto.type !== undefined
              ? { options: this.jsonValue(optionTypes.has(type) ? options : undefined) }
              : {}),
            ...(dto.repeaterFields !== undefined || dto.type !== undefined
              ? { repeaterFields: this.jsonValue(type === CustomFieldType.repeater ? repeaterFields : undefined) }
              : {}),
          },
          include: { pages: { select: { pageId: true, groupId: true } } },
        });
      });
      return { status: 200, message: 'Custom field updated successfully', customField: this.withPageIds(customField) };
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async updateStatus(id: string, dto: UpdateCustomFieldStatusDto) {
    const current = await this.findField(id);
    const customField = await this.prisma.customField.update({
      where: { id: current.id }, data: { status: dto.status },
    });
    return { status: 200, message: `Custom field status changed to ${dto.status}`, customField };
  }

  async delete(id: string) {
    const current = await this.findField(id);
    const [assignments, values] = await Promise.all([
      this.prisma.customFieldPage.count({ where: { customFieldId: current.id } }),
      this.prisma.pageCustomFieldValue.count({ where: { customFieldId: current.id } }),
    ]);
    if (assignments || values) {
      throw new ConflictException(
        `Custom field is assigned to ${assignments} page(s) and has ${values} saved value(s). Remove assignments before deleting it.`,
      );
    }
    await this.prisma.customField.delete({ where: { id: current.id } });
    return { status: 200, message: 'Custom field deleted successfully' };
  }

  private async findField(id: string, includePages = false) {
    const isNumeric = /^\d+$/.test(id);
    const customField = await this.prisma.customField.findFirst({
      where: isNumeric ? { id: BigInt(id) } : { uuid: id },
      include: includePages ? { pages: { select: { pageId: true, groupId: true } } } : undefined,
    });
    if (!customField) throw new NotFoundException('Custom field not found');
    return customField as typeof customField & { pages?: { pageId: bigint; groupId: bigint | null }[] };
  }

  private async validateAssignments(items: { pageId: string; groupId?: string }[]) {
    const assignments = items.map(({ pageId, groupId }) => {
      if (!/^[1-9]\d*$/.test(pageId)) throw new BadRequestException('Page IDs must be positive integers');
      if (groupId && !/^[1-9]\d*$/.test(groupId)) throw new BadRequestException('Group IDs must be positive integers');
      return { pageId: BigInt(pageId), groupId: groupId ? BigInt(groupId) : null };
    });
    const pageIds = assignments.map(({ pageId }) => pageId);
    if (new Set(pageIds.map(String)).size !== pageIds.length) {
      throw new BadRequestException('A field can only be assigned once to each page');
    }
    if (!assignments.length) return assignments;
    const count = await this.prisma.page.count({ where: { id: { in: pageIds }, deletedAt: null } });
    if (count !== pageIds.length) throw new BadRequestException('One or more assigned pages do not exist');
    const groupIds = assignments.flatMap(({ groupId }) => groupId ? [groupId] : []);
    if (groupIds.length) {
      const groups = await this.prisma.customFieldGroup.findMany({
        where: { id: { in: groupIds }, deletedAt: null },
        select: { id: true, pageId: true },
      });
      const groupPages = new Map(groups.map(({ id, pageId }) => [id.toString(), pageId.toString()]));
      if (groups.length !== groupIds.length || assignments.some(({ pageId, groupId }) => groupId && groupPages.get(groupId.toString()) !== pageId.toString())) {
        throw new BadRequestException('Each selected group must belong to its assigned page');
      }
    }
    return assignments;
  }

  private validateConfiguration(type: CustomFieldType, options?: { label: string; value: string }[], repeaterFields?: { name: string; type: CustomFieldType }[]) {
    if (optionTypes.has(type)) {
      if (!options?.length) throw new BadRequestException('This field type requires at least one option');
      if (new Set(options.map(({ value }) => value)).size !== options.length) {
        throw new BadRequestException('Option values must be unique');
      }
    }
    if (type === CustomFieldType.repeater) {
      if (!repeaterFields?.length) throw new BadRequestException('Repeater fields require at least one sub-field');
      if (repeaterFields.some((field) => field.type === CustomFieldType.repeater)) {
        throw new BadRequestException('Nested repeater fields are not supported');
      }
      if (new Set(repeaterFields.map(({ name }) => name)).size !== repeaterFields.length) {
        throw new BadRequestException('Repeater field names must be unique');
      }
    }
  }

  private jsonValue(value?: unknown[]) {
    return value?.length ? (value as Prisma.InputJsonValue) : Prisma.DbNull;
  }

  private withPageIds<T extends { pages?: { pageId: bigint; groupId: bigint | null }[] }>(field: T) {
    const { pages, ...rest } = field;
    return {
      ...rest,
      pageIds: pages?.map(({ pageId }) => pageId.toString()) || [],
      pageAssignments: pages?.map(({ pageId, groupId }) => ({
        pageId: pageId.toString(),
        groupId: groupId?.toString(),
      })) || [],
    };
  }

  private handlePrismaError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('A custom field with this field name already exists');
    }
    throw error;
  }
}
