import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TestimonialStatus } from '@prisma/client';
import sanitizeHtml from 'sanitize-html';
import { PrismaService } from '../../prisma/prisma.service';
import { menuActions, menuSubject } from '../menu/menu-actions';
import type {
  CreateTestimonialDto,
  ListTestimonialsDto,
  UpdateTestimonialDto,
  UpdateTestimonialStatusDto,
} from './dto/testimonial.dto';

@Injectable()
export class TestimonialService {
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
    if (roles.some(({ role }) => role.isActive && role.name === 'Super Admin'))
      return;

    const menu = await this.prisma.menu.findUnique({
      where: { slug: 'testimonials' },
    });
    const subject = menuSubject(menu?.slug || 'testimonials');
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
        'You do not have permission to manage testimonials',
      );
    }
  }

  async list(query: ListTestimonialsDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const where: Prisma.TestimonialWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.rating !== undefined && query.rating !== null
        ? { rating: query.rating }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { shortDescription: { contains: search } },
            ],
          }
        : {}),
    };
    const orderBy = {
      [query.sortBy || 'createdAt']: query.sortOrder || 'desc',
    } as Prisma.TestimonialOrderByWithRelationInput;

    const [testimonials, total] = await this.prisma.$transaction([
      this.prisma.testimonial.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.testimonial.count({ where }),
    ]);

    return {
      status: 200,
      testimonials,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getOne(id: string) {
    const testimonial = await this.findTestimonial(id);
    return { status: 200, testimonial };
  }

  async create(dto: CreateTestimonialDto) {
    const testimonial = await this.prisma.testimonial.create({
      data: {
        name: dto.name.trim(),
        date: this.toDate(dto.date),
        shortDescription: this.richText(dto.shortDescription),
        rating: dto.rating ?? null,
        status: dto.status || TestimonialStatus.active,
      },
    });
    return {
      status: 201,
      message: 'Testimonial created successfully',
      testimonial,
    };
  }

  async update(id: string, dto: UpdateTestimonialDto) {
    const current = await this.findTestimonial(id);
    const testimonial = await this.prisma.testimonial.update({
      where: { id: current.id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.date !== undefined ? { date: this.toDate(dto.date) } : {}),
        ...(dto.shortDescription !== undefined
          ? { shortDescription: this.richText(dto.shortDescription) }
          : {}),
        ...(dto.rating !== undefined ? { rating: dto.rating } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });
    return {
      status: 200,
      message: 'Testimonial updated successfully',
      testimonial,
    };
  }

  async updateStatus(id: string, dto: UpdateTestimonialStatusDto) {
    const current = await this.findTestimonial(id);
    const testimonial = await this.prisma.testimonial.update({
      where: { id: current.id },
      data: { status: dto.status },
    });
    return {
      status: 200,
      message: `Testimonial status changed to ${dto.status}`,
      testimonial,
    };
  }

  async delete(id: string) {
    const current = await this.findTestimonial(id);
    await this.prisma.testimonial.update({
      where: { id: current.id },
      data: { deletedAt: new Date() },
    });
    return { status: 200, message: 'Testimonial deleted successfully' };
  }

  private async findTestimonial(id: string) {
    const isNumeric = /^\d+$/.test(id);
    const testimonial = await this.prisma.testimonial.findFirst({
      where: {
        deletedAt: null,
        ...(isNumeric ? { id: BigInt(id) } : { uuid: id }),
      },
    });
    if (!testimonial) throw new NotFoundException('Testimonial not found');
    return testimonial;
  }

  private toDate(value?: string | null) {
    return value ? new Date(`${value}T00:00:00.000Z`) : null;
  }

  private richText(value: string) {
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
        a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }),
      },
    }).trim();
    const text = clean
      .replace(/<br\s*\/?\s*>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;|&#160;/gi, '')
      .trim();
    if (!clean || !text)
      throw new BadRequestException('Short description is required');
    return clean;
  }
}
