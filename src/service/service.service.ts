import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ServiceStatus } from '@prisma/client';
import { unlink } from 'fs/promises';
import { basename, join, resolve } from 'path';
import sanitizeHtml from 'sanitize-html';
import { PrismaService } from '../../prisma/prisma.service';
import { menuActions, menuSubject } from '../menu/menu-actions';
import {
  CreateServiceDto,
  ListServicesDto,
  UpdateServiceDto,
  UpdateServiceStatusDto,
} from './dto/service.dto';

import { parseServicePageDetails, withServicePageDetails } from './service-details-content';

type ServiceFiles = {
  featureImage?: Express.Multer.File;
  serviceBanner?: Express.Multer.File;
};

@Injectable()
export class ServiceService {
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
    if (
      roles.some(({ role }) => role.isActive && role.name === 'Super Admin')
    ) {
      return;
    }
    const menu = await this.prisma.menu.findUnique({
      where: { slug: 'services' },
    });
    const subject = menuSubject(menu?.slug || 'services');
    const allowed =
      menu?.isActive &&
      menuActions(menu).includes(action) &&
      roles.some(
        ({ role }) =>
          role.isActive &&
          role.permissions.some(
            ({ permission }) =>
              permission.subject === subject && permission.action === action,
          ),
      );
    if (!allowed) {
      throw new ForbiddenException(
        'You do not have permission to manage services',
      );
    }
  }

  async list(query: ListServicesDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const where: Prisma.ServiceWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.showHome !== undefined ? { showHome: query.showHome } : {}),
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
    } as Prisma.ServiceOrderByWithRelationInput;

    const [services, total] = await this.prisma.$transaction([
      this.prisma.service.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.service.count({ where }),
    ]);

    return {
      status: 200,
      services,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getPublic(slug: string) {
    const service = await this.prisma.service.findFirst({
      where: { slug, status: ServiceStatus.active, deletedAt: null },
    });
    if (!service) throw new NotFoundException('Service not found');
    return { status: 200, service };
  }

  async getOne(id: string) {
    const service = await this.findService(id);
    return { status: 200, service };
  }

  async create(dto: CreateServiceDto, files?: ServiceFiles) {
    try {
      const showHome = dto.showHome ?? dto.show_home ?? false;
      const service = await this.prisma.service.create({
        data: {
          title: dto.title.trim(),
          slug: dto.slug || this.slugify(dto.title),
          heading: this.optionalText(dto.heading),
          shortDescription: dto.shortDescription.trim(),
          description: this.richText(dto.description) || null,
          ...(dto.details !== undefined && dto.details !== null
            ? { details: withServicePageDetails(undefined, parseServicePageDetails(dto.details)) }
            : {}),
          featureImage: this.imagePath(files?.featureImage),
          serviceBanner: this.imagePath(files?.serviceBanner),
          showHome,
          status: dto.status || ServiceStatus.active,
        },
      });

      return {
        status: 201,
        message: 'Service created successfully',
        service,
      };
    } catch (error) {
      if (files?.featureImage) await this.removeImage(this.imagePath(files.featureImage));
      if (files?.serviceBanner) await this.removeImage(this.imagePath(files.serviceBanner));
      this.handlePrismaError(error);
    }
  }

  async update(
    id: string,
    dto: UpdateServiceDto,
    files?: ServiceFiles,
  ) {
    const current = await this.findService(id);

    try {
      const showHomeValue =
        dto.showHome !== undefined
          ? dto.showHome
          : dto.show_home !== undefined
            ? dto.show_home
            : undefined;

      const service = await this.prisma.service.update({
        where: { id: current.id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.heading !== undefined
            ? { heading: this.optionalText(dto.heading) }
            : {}),
          ...(dto.shortDescription !== undefined
            ? { shortDescription: dto.shortDescription.trim() }
            : {}),
          ...(dto.description !== undefined
            ? { description: this.richText(dto.description) || null }
            : {}),
          ...(dto.details !== undefined && dto.details !== null
            ? { details: withServicePageDetails(current.details, parseServicePageDetails(dto.details)) }
            : {}),
          ...(files?.featureImage || dto.removeFeatureImage
            ? { featureImage: this.imagePath(files?.featureImage) }
            : {}),
          ...(files?.serviceBanner || dto.removeServiceBanner
            ? { serviceBanner: this.imagePath(files?.serviceBanner) }
            : {}),
          ...(showHomeValue !== undefined ? { showHome: showHomeValue } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
        },
      });

      if (files?.featureImage || dto.removeFeatureImage) {
        await this.removeImage(current.featureImage);
      }
      if (files?.serviceBanner || dto.removeServiceBanner) {
        await this.removeImage(current.serviceBanner);
      }

      return {
        status: 200,
        message: 'Service updated successfully',
        service,
      };
    } catch (error) {
      if (files?.featureImage) await this.removeImage(this.imagePath(files.featureImage));
      if (files?.serviceBanner) await this.removeImage(this.imagePath(files.serviceBanner));
      this.handlePrismaError(error);
    }
  }

  async updateStatus(id: string, dto: UpdateServiceStatusDto) {
    const current = await this.findService(id);
    const service = await this.prisma.service.update({
      where: { id: current.id },
      data: { status: dto.status },
    });

    return {
      status: 200,
      message: `Service status changed to ${dto.status}`,
      service,
    };
  }

  async delete(id: string) {
    const current = await this.findService(id);
    await this.prisma.service.update({
      where: { id: current.id },
      data: { deletedAt: new Date() },
    });
    return {
      status: 200,
      message: 'Service deleted successfully',
    };
  }

  private async findService(id: string) {
    const isNumeric = /^\d+$/.test(id);
    const service = await this.prisma.service.findFirst({
      where: {
        deletedAt: null,
        ...(isNumeric ? { id: BigInt(id) } : { OR: [{ uuid: id }, { slug: id }] }),
      },
    });
    if (!service) throw new NotFoundException('Service not found');
    return service;
  }

  private slugify(value: string) {
    const slug = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug) {
      throw new BadRequestException('A valid title or slug is required');
    }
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

  private optionalText(value?: string | null) {
    const text = value?.trim();
    return text || null;
  }


  private imagePath(file?: Express.Multer.File) {
    return file ? `/uploads/service-images/${file.filename}` : null;
  }

  private async removeImage(imagePath?: string | null) {
    if (!imagePath?.startsWith('/uploads/service-images/')) return;
    const uploadRoot = resolve(process.cwd(), 'uploads', 'service-images');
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
      throw new ConflictException('A service with this slug already exists');
    }
    throw error;
  }
}

