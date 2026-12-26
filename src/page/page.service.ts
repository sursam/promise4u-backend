import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PageStatus, Prisma, RobotsIndex } from '@prisma/client';
import { unlink } from 'fs/promises';
import { randomUUID } from 'crypto';
import { SavePlanDto } from './dto/plan.dto';
import { basename, join, resolve } from 'path';
import sanitizeHtml from 'sanitize-html';
import { menuActions, menuSubject } from '../menu/menu-actions';
import { PrismaService } from '../../prisma/prisma.service';
import { PageCustomFieldService } from '../custom-field/page-custom-field.service';
import {
  CreatePageDto,
  ListPagesDto,
  UpdatePageDto,
  UpdatePageStatusDto,
} from './dto/page.dto';

type PageImages = {
  featureImage?: Express.Multer.File[];
  ogImage?: Express.Multer.File[];
};

@Injectable()
export class PageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pageCustomFields: PageCustomFieldService,
  ) {}

  async authorize(user: { id: bigint; status: number }, action: string, scope: 'pages' | 'plans-management' = 'pages') {
    if (user.status !== 1) throw new ForbiddenException();
    const roles = await this.prisma.userRole.findMany({
      where: { userId: user.id },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (
      roles.some(({ role }) => role.isActive && role.name === 'Super Admin')
    ) {
      return;
    }
    const menu = await this.prisma.menu.findUnique({ where: { slug: scope } })
      || (scope === 'pages' ? await this.prisma.menu.findUnique({ where: { slug: 'page-management' } }) : null);
    const subject = menuSubject(menu?.slug || scope);
    const allowed =
      menu?.isActive &&
      menuActions(menu).includes(action) &&
      roles.some(
        ({ role }) =>
          role.isActive &&
          role.permissions.some(
            ({ permission }) =>
              menuSubject(permission.subject) === subject && permission.action === action,
          ),
      );
    if (!allowed) {
      throw new ForbiddenException(
        scope === 'pages' ? 'You do not have permission to manage pages' : 'You do not have permission to manage plans',
      );
    }
  }

  private async findCarePlans() {
    const page = await this.prisma.page.findFirst({ where: { slug: 'care-plans', deletedAt: null } });
    if (!page) throw new NotFoundException('Care Plans page not found');
    return page;
  }

  async getCarePlans() {
    const page = await this.findCarePlans();
    const fields = await this.pageCustomFields.getForPage(page.id);
    return { status: 200, page, fields: fields.filter(field => field.name !== "care_plan_cards") };
  }

  async listCarePlanCards() {
    const { id } = await this.findCarePlans();
    const record = await this.findPlanCardsRecord(this.prisma, id);
    return { plans: this.planRows(record.value).sort((a, b) => a.sortOrder - b.sortOrder) };
  }

  async getCarePlanCard(id: string) {
    const { plans } = await this.listCarePlanCards();
    const plan = plans.find(item => item.id === id);
    if (!plan) throw new NotFoundException('Plan not found');
    return { plan };
  }

  async saveCarePlanCard(dto: SavePlanDto, id?: string) {
    const page = await this.findCarePlans();
    const { id: valueId } = await this.findPlanCardsRecord(this.prisma, page.id);
    return this.prisma.$transaction(async tx => {
      // Serialize edits to the shared list so concurrent saves retain both changes.
      await tx.$queryRaw`SELECT id FROM page_custom_field_values WHERE id = ${valueId} FOR UPDATE`;
      const record = await tx.pageCustomFieldValue.findUniqueOrThrow({ where: { id: valueId } });
      const rows = this.planRows(record.value);
      const index = id ? rows.findIndex(row => row.id === id) : rows.length;
      if (index < 0) throw new NotFoundException('Plan not found');
      const plan = { ...rows[index], ...dto, id: id ?? randomUUID() };
      rows[index] = plan;
      await tx.pageCustomFieldValue.update({ where: { id: valueId }, data: { value: rows } });
      return { plan };
    });
  }

  private async findPlanCardsRecord(db: Prisma.TransactionClient, pageId: bigint) {
    const record = await db.pageCustomFieldValue.findFirst({
      where: { pageId, customField: { name: 'care_plan_cards' } },
    });
    if (!record) throw new NotFoundException('Plan cards are not configured');
    return record;
  }

  private planRows(value: Prisma.JsonValue) {
    if (!Array.isArray(value)) return [];
    return value.flatMap((row, index) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return [];
      return [{
        ...row,
        id: typeof row.id === 'string' && row.id ? row.id : `legacy-${index + 1}`,
        title: typeof row.title === 'string' ? row.title : '',
        price: typeof row.price === 'number' || typeof row.price === 'string' ? String(row.price) : '',
        period: typeof row.period === 'string' ? row.period : '',
        points: typeof row.points === 'string' ? row.points : '',
        href: typeof row.href === 'string' ? row.href : '',
        sortOrder: typeof row.sortOrder === 'number' ? row.sortOrder : index,
        status: row.status === 'inactive' ? 'inactive' : 'active',
      }];
    });
  }

  async updateCarePlans(dto: UpdatePageDto, files: Express.Multer.File[]) {
    const page = await this.findCarePlans();
    return this.update(String(page.id), { ...dto, slug: page.slug }, files);
  }

  async list(query: ListPagesDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const where: Prisma.PageWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search } },
              { slug: { contains: search } },
              { heading: { contains: search } },
            ],
          }
        : {}),
    };
    const orderBy = {
      [query.sortBy || 'createdAt']: query.sortOrder || 'desc',
    } as Prisma.PageOrderByWithRelationInput;

    const [pages, total] = await this.prisma.$transaction([
      this.prisma.page.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.page.count({ where }),
    ]);

    return {
      status: 200,
      pages,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getOne(id: string) {
    const page = await this.findPage(id);
    return { status: 200, page };
  }

  async getCustomFields(id: string) {
    const page = await this.findPage(id);
    const fields = await this.pageCustomFields.getForPage(page.id);
    return { status: 200, fields: page.slug === "care-plans" ? fields.filter(field => field.name !== "care_plan_cards") : fields };
  }

  async getPublicPage(slug: string) {
    const rawSlug = slug?.trim();
    const isHome = rawSlug === '' || rawSlug === 'home' || rawSlug === '/';
    const page = await this.prisma.page.findFirst({
      where: {
        ...(isHome ? { OR: [{ slug: '/' }, { slug: 'home' }, { slug: '' }] } : { slug: rawSlug }),
        status: PageStatus.published,
        deletedAt: null,
      },
    });
    if (!page) throw new NotFoundException('Page not found');
    const customFields = await this.pageCustomFields.getForPage(page.id);
    if (page.slug === 'care-plans') {
      const cards = customFields.find(field => field.name === 'care_plan_cards');
      if (cards) cards.value = this.planRows(cards.value)
        .filter(plan => plan.status === 'active')
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return { status: 200, page, customFields };
  }

  async create(dto: CreatePageDto, uploadedFiles: Express.Multer.File[] = []) {
    const status = dto.status || PageStatus.draft;
    const files = this.partitionUploads(uploadedFiles);

    try {
      this.validateUploads(uploadedFiles, files);
      const page = await this.prisma.$transaction(async (tx) => {
        const created = await tx.page.create({
          data: {
            title: dto.title.trim(),
            slug: dto.slug || this.slugify(dto.title),
            shortDescription: this.richText(dto.shortDescription),
            description: this.richText(dto.description) || '',
            heading: this.optionalText(dto.heading),
            featureImage: this.imagePath(files.featureImage?.[0]),
            metaTitle: this.optionalText(dto.metaTitle),
            metaKeywords: this.optionalText(dto.metaKeywords),
            metaDescription: this.optionalText(dto.metaDescription),
            ogImage: this.imagePath(files.ogImage?.[0]),
            robotsIndex: dto.robotsIndex || RobotsIndex.index,
            status,
            publishedAt: status === PageStatus.published ? new Date() : null,
          },
        });
        await this.assignPageBannerField(created.id, tx);
        await this.pageCustomFields.saveValues(
          created.id,
          dto.customFields,
          files.customFields,
          tx,
        );
        return created;
      });

      return { status: 201, message: 'Page created successfully', page };
    } catch (error) {
      await this.removeNewUploads(uploadedFiles);
      this.handlePrismaError(error);
    }
  }

  private async assignPageBannerField(pageId: bigint, tx: Prisma.TransactionClient) {
    const field = await tx.customField.findUnique({ where: { name: 'page_banner' } });
    if (!field) return;
    let group = await tx.customFieldGroup.findFirst({
      where: { pageId, name: 'Page Banner', deletedAt: null },
    });
    group ??= await tx.customFieldGroup.create({
      data: { pageId, name: 'Page Banner', status: 'active', sortOrder: 0 },
    });
    await tx.customFieldPage.upsert({
      where: { customFieldId_pageId: { customFieldId: field.id, pageId } },
      create: { customFieldId: field.id, pageId, groupId: group.id },
      update: { groupId: group.id },
    });
  }

  async update(id: string, dto: UpdatePageDto, uploadedFiles: Express.Multer.File[] = []) {
    const current = await this.findPage(id);
    const status = dto.status || current.status;
    const files = this.partitionUploads(uploadedFiles);
    const newFeatureImage = files.featureImage?.[0];
    const newOgImage = files.ogImage?.[0];

    try {
      this.validateUploads(uploadedFiles, files);
      if (current.slug === 'care-plans' && dto.customFields && 'care_plan_cards' in dto.customFields) {
        throw new BadRequestException('Edit plan cards in Plans Management.');
      }
      const page = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.page.update({
          where: { id: current.id },
          data: {
            ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
            ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
            ...(dto.shortDescription !== undefined
              ? { shortDescription: this.richText(dto.shortDescription) }
              : {}),
            ...(dto.description !== undefined
              ? { description: this.richText(dto.description) || '' }
              : {}),
            ...(dto.heading !== undefined
              ? { heading: this.optionalText(dto.heading) }
              : {}),
            ...(newFeatureImage || dto.removeFeatureImage
              ? { featureImage: this.imagePath(newFeatureImage) }
              : {}),
            ...(dto.metaTitle !== undefined
              ? { metaTitle: this.optionalText(dto.metaTitle) }
              : {}),
            ...(dto.metaKeywords !== undefined
              ? { metaKeywords: this.optionalText(dto.metaKeywords) }
              : {}),
            ...(dto.metaDescription !== undefined
              ? { metaDescription: this.optionalText(dto.metaDescription) }
              : {}),
            ...(newOgImage || dto.removeOgImage
              ? { ogImage: this.imagePath(newOgImage) }
              : {}),
            ...(dto.robotsIndex !== undefined
              ? { robotsIndex: dto.robotsIndex }
              : {}),
            ...(dto.status !== undefined
              ? {
                  status,
                  publishedAt:
                    status === PageStatus.published
                      ? current.publishedAt || new Date()
                      : null,
                }
              : {}),
          },
        });
        await this.pageCustomFields.saveValues(
          current.id,
          dto.customFields,
          files.customFields,
          tx,
        );
        return updated;
      });

      if (newFeatureImage || dto.removeFeatureImage) {
        await this.removeImage(current.featureImage);
      }
      if (newOgImage || dto.removeOgImage) {
        await this.removeImage(current.ogImage);
      }

      return { status: 200, message: 'Page updated successfully', page };
    } catch (error) {
      await this.removeNewUploads(uploadedFiles);
      this.handlePrismaError(error);
    }
  }

  async updateStatus(id: string, dto: UpdatePageStatusDto) {
    const current = await this.findPage(id);
    const page = await this.prisma.page.update({
      where: { id: current.id },
      data: {
        status: dto.status,
        publishedAt:
          dto.status === PageStatus.published
            ? current.publishedAt || new Date()
            : null,
      },
    });

    return {
      status: 200,
      message: `Page status changed to ${dto.status}`,
      page,
    };
  }

  async delete(id: string) {
    const current = await this.findPage(id);
    await this.prisma.page.update({
      where: { id: current.id },
      data: { deletedAt: new Date() },
    });
    return { status: 200, message: 'Page deleted successfully' };
  }

  private async findPage(id: string) {
    const page = await this.prisma.page.findFirst({
      where: { id: this.parseId(id), deletedAt: null },
    });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  private parseId(id: string) {
    if (!/^[1-9]\d*$/.test(id)) {
      throw new BadRequestException('Page id must be a positive integer');
    }
    return BigInt(id);
  }

  private slugify(value: string) {
    const slug = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug)
      throw new BadRequestException('A valid title or slug is required');
    return slug;
  }

  private richText(value?: string) {
    if (!value) return null;
    const clean = sanitizeHtml(value, {
      allowedTags: [
        'p',
        'br',
        'strong',
        'b',
        'em',
        'i',
        'u',
        's',
        'h2',
        'h3',
        'h4',
        'ul',
        'ol',
        'li',
        'blockquote',
        'a',
      ],
      allowedAttributes: { a: ['href', 'target', 'rel'] },
      allowedSchemes: ['http', 'https', 'mailto', 'tel'],
      transformTags: {
        a: sanitizeHtml.simpleTransform('a', {
          rel: 'noopener noreferrer',
        }),
      },
    }).trim();
    return clean || null;
  }

  private optionalText(value?: string) {
    const text = value?.trim();
    return text || null;
  }

  private imagePath(file?: Express.Multer.File) {
    return file ? `/uploads/page-images/${file.filename}` : null;
  }

  private async removeNewUploads(files: Express.Multer.File[]) {
    await Promise.all(
      files.map((file) =>
        file ? this.removeImage(this.imagePath(file)) : Promise.resolve(),
      ),
    );
  }

  private partitionUploads(files: Express.Multer.File[]): PageImages & { customFields: Express.Multer.File[] } {
    return {
      featureImage: files.filter((file) => file.fieldname === 'featureImage'),
      ogImage: files.filter((file) => file.fieldname === 'ogImage'),
      customFields: files.filter((file) => file.fieldname.startsWith('customField.')),
    };
  }

  private validatePageImages(files: PageImages) {
    for (const [label, list] of [['Feature image', files.featureImage], ['OG image', files.ogImage]] as const) {
      if ((list?.length || 0) > 1) throw new BadRequestException(`${label} accepts only one image`);
      if (list?.some((file) => !['image/webp', 'image/jpeg', 'image/png'].includes(file.mimetype))) {
        throw new BadRequestException(`${label} must be a WebP, JPEG, or PNG image`);
      }
    }
  }

  private validateUploads(uploadedFiles: Express.Multer.File[], files: PageImages) {
    const unknown = uploadedFiles.find(
      (file) =>
        file.fieldname !== 'featureImage' &&
        file.fieldname !== 'ogImage' &&
        !file.fieldname.startsWith('customField.'),
    );
    if (unknown) throw new BadRequestException(`Unknown upload field: ${unknown.fieldname}`);
    this.validatePageImages(files);
  }

  private async removeImage(imagePath?: string | null) {
    if (!imagePath?.startsWith('/uploads/page-images/')) return;
    const uploadRoot = resolve(process.cwd(), 'uploads', 'page-images');
    const target = resolve(join(uploadRoot, basename(imagePath)));
    if (!target.startsWith(`${uploadRoot}\\`) && target !== uploadRoot) return;
    await unlink(target).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }

  private handlePrismaError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('A page with this slug already exists');
    }
    throw error;
  }
}
