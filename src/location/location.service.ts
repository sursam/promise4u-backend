import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LocationStatus, Prisma } from '@prisma/client';
import { unlink } from 'fs/promises';
import { basename, join, resolve } from 'path';
import sanitizeHtml from 'sanitize-html';
import { PrismaService } from '../../prisma/prisma.service';
import { menuActions, menuSubject } from '../menu/menu-actions';
import {
  CreateLocationDto,
  ListLocationsDto,
  UpdateLocationDto,
  UpdateLocationStatusDto,
} from './dto/location.dto';

@Injectable()
export class LocationService {
  constructor(private readonly prisma: PrismaService) { }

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
      where: { slug: 'locations' },
    });
    const subject = menuSubject(menu?.slug || 'locations');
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
        'You do not have permission to manage locations',
      );
    }
  }

  async list(query: ListLocationsDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const where: Prisma.LocationWhereInput = {
      deletedAt: null,
      ...(query.countryId ? { countryId: this.parseCountryId(query.countryId) } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
          OR: [
            { title: { contains: search } },
            { slug: { contains: search } },
            { heading: { contains: search } },
            { country: { name: { contains: search } } },
          ],
        }
        : {}),
    };
    const orderBy = {
      [query.sortBy || 'createdAt']: query.sortOrder || 'desc',
    } as Prisma.LocationOrderByWithRelationInput;

    const [locations, total] = await this.prisma.$transaction([
      this.prisma.location.findMany({
        where,
        include: { country: { select: { id: true, name: true, iso2: true } } },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.location.count({ where }),
    ]);

    return {
      status: 200,
      locations,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getOne(id: string) {
    const location = await this.findLocation(id);
    return { status: 200, location };
  }

  async countries() {
    const countries = await this.prisma.country.findMany({
      where: { isActive: true, deletedAt: null },
      select: { id: true, name: true, iso2: true },
      orderBy: { name: 'asc' },
    });
    return { status: 200, countries };
  }

  async create(dto: CreateLocationDto, featureImage?: Express.Multer.File) {
    const countryId = await this.validateCountry(dto.countryId);
    try {
      const location = await this.prisma.location.create({
        data: {
          title: dto.title.trim(),
          countryId,
          slug: dto.slug || this.slugify(dto.title),
          heading: this.optionalText(dto.heading),
          shortDescription: this.richText(dto.shortDescription),
          iframeUrl: this.optionalText(dto.iframeUrl),
          description: this.richText(dto.description) || '',
          featureImage: this.imagePath(featureImage),
          status: dto.status || LocationStatus.active,
        },
      });

      return {
        status: 201,
        message: 'Location created successfully',
        location,
      };
    } catch (error) {
      if (featureImage) await this.removeImage(this.imagePath(featureImage));
      this.handlePrismaError(error);
    }
  }

  async update(
    id: string,
    dto: UpdateLocationDto,
    featureImage?: Express.Multer.File,
  ) {
    const current = await this.findLocation(id);
    const countryId = await this.validateCountry(dto.countryId);

    try {
      const location = await this.prisma.location.update({
        where: { id: current.id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          countryId,
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.shortDescription !== undefined ? { shortDescription: this.richText(dto.shortDescription) } : {}),
          ...(dto.heading !== undefined
            ? { heading: this.optionalText(dto.heading) }
            : {}),
          ...(dto.iframeUrl !== undefined
            ? { iframeUrl: this.optionalText(dto.iframeUrl) }
            : {}),
          ...(dto.description !== undefined
            ? { description: this.richText(dto.description) || '' }
            : {}),
          ...(featureImage || dto.removeFeatureImage
            ? { featureImage: this.imagePath(featureImage) }
            : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
        },
      });

      if (featureImage || dto.removeFeatureImage) {
        await this.removeImage(current.featureImage);
      }

      return {
        status: 200,
        message: 'Location updated successfully',
        location,
      };
    } catch (error) {
      if (featureImage) await this.removeImage(this.imagePath(featureImage));
      this.handlePrismaError(error);
    }
  }

  async updateStatus(id: string, dto: UpdateLocationStatusDto) {
    const current = await this.findLocation(id);
    const location = await this.prisma.location.update({
      where: { id: current.id },
      data: { status: dto.status },
    });

    return {
      status: 200,
      message: `Location status changed to ${dto.status}`,
      location,
    };
  }

  async delete(id: string) {
    const current = await this.findLocation(id);
    await this.prisma.location.update({
      where: { id: current.id },
      data: { deletedAt: new Date() },
    });
    return { status: 200, message: 'Location deleted successfully' };
  }

  private async findLocation(id: string) {
    const isNumeric = /^\d+$/.test(id);
    const location = await this.prisma.location.findFirst({
      where: {
        deletedAt: null,
        ...(isNumeric ? { id: BigInt(id) } : { OR: [{ uuid: id }, { slug: id }] }),
      },
      include: { country: { select: { id: true, name: true, iso2: true } } },
    });
    if (!location) throw new NotFoundException('Location not found');
    return location;
  }

  private parseId(id: string) {
    if (!/^[1-9]\d*$/.test(id)) {
      throw new BadRequestException('Location id must be a positive integer');
    }
    return BigInt(id);
  }

  private parseCountryId(id: string) {
    if (!/^[1-9]\d*$/.test(id)) throw new BadRequestException('Country id must be a positive integer');
    return BigInt(id);
  }

  private async validateCountry(id?: string) {
    if (!id) throw new BadRequestException('Country is required');
    const countryId = this.parseCountryId(id);
    const country = await this.prisma.country.findFirst({
      where: { id: countryId, isActive: true, deletedAt: null },
      select: { id: true },
    });
    if (!country) throw new BadRequestException('Selected country does not exist or is inactive');
    return countryId;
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

  private optionalText(value?: string | null) {
    const text = value?.trim();
    return text || null;
  }

  private imagePath(file?: Express.Multer.File) {
    return file ? `/uploads/location-images/${file.filename}` : null;
  }

  private async removeImage(imagePath?: string | null) {
    if (!imagePath?.startsWith('/uploads/location-images/')) return;
    const uploadRoot = resolve(process.cwd(), 'uploads', 'location-images');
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
      throw new ConflictException('A location with this slug already exists');
    }
    throw error;
  }
}
