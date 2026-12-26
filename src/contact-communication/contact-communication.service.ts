import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ContactSubmissionStatus, Prisma, ServiceStatus } from '@prisma/client';
import sanitizeHtml from 'sanitize-html';
import { PrismaService } from '../../prisma/prisma.service';
import { menuActions, menuSubject } from '../menu/menu-actions';
import {
  CreateContactSubmissionDto,
  CreateServiceEnquiryDto,
  ListContactSubmissionsDto,
  ListServiceEnquiriesDto,
  UpdateContactSubmissionStatusDto,
} from './dto/contact-communication.dto';
import { ServiceEnquiryMailService } from './service-enquiry-mail.service';

@Injectable()
export class ContactCommunicationService {
  private readonly logger = new Logger(ContactCommunicationService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: ServiceEnquiryMailService,
  ) {}

  async authorize(user: { id: bigint; status: number }, action: string) {
    if (user.status !== 1) throw new ForbiddenException();
    const roles = await this.prisma.userRole.findMany({
      where: { userId: user.id },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });
    if (roles.some(({ role }) => role.isActive && role.name === 'Super Admin')) return;
    const menu = await this.prisma.menu.findUnique({ where: { slug: 'communication' } });
    const subject = menuSubject(menu?.slug || 'communication');
    const allowed = menu?.isActive && menuActions(menu).includes(action) && roles.some(
      ({ role }) => role.isActive && role.permissions.some(
        ({ permission }) => permission.subject === subject && permission.action === action,
      ),
    );
    if (!allowed) throw new ForbiddenException('You do not have permission to manage communications');
  }

  async create(dto: CreateContactSubmissionDto) {
    const contact = {
      name: this.plain(dto.name),
      email: dto.email.toLowerCase(),
      phone: dto.phone ? this.plain(dto.phone) : undefined,
      subject: this.plain(dto.subject),
      message: this.plain(dto.message, true),
    };
    const submission = await this.prisma.contactSubmission.create({
      data: {
        ...contact,
        phone: contact.phone || null,
      },
      select: { uuid: true, createdAt: true },
    });
    try {
      await this.mail.sendContactSubmission(contact, await this.getAdminEmail());
    } catch {
      this.logger.warn('A saved contact message could not be emailed.');
    }
    return { status: 201, message: 'Thank you. Your message has been received.', submission };
  }

  async createServiceEnquiry(dto: CreateServiceEnquiryDto) {
    const service = await this.prisma.service.findFirst({
      where: { slug: dto.serviceSlug, status: ServiceStatus.active, deletedAt: null },
      select: { id: true, title: true, slug: true },
    });
    if (!service) throw new NotFoundException('The selected service is not available');

    const enquiry = {
      name: this.plain(dto.name),
      email: dto.email.toLowerCase(),
      phone: this.plain(dto.phone),
      serviceTitle: this.plain(service.title),
      serviceSlug: service.slug,
      message: this.plain(dto.message, true),
    };
    const submission = await this.prisma.serviceEnquiry.create({
      data: {
        serviceId: service.id,
        serviceTitle: enquiry.serviceTitle,
        serviceSlug: enquiry.serviceSlug,
        name: enquiry.name,
        email: enquiry.email,
        phone: enquiry.phone,
        message: enquiry.message,
      },
      select: { uuid: true, createdAt: true },
    });

    try {
      await this.mail.sendServiceEnquiry(enquiry, await this.getAdminEmail());
    } catch {
      this.logger.warn('A saved service enquiry could not be emailed.');
    }

    return { status: 201, message: 'Thank you. Your service enquiry has been received.', submission };
  }

  async listServiceEnquiries(query: ListServiceEnquiriesDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const where: Prisma.ServiceEnquiryWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(search ? { OR: [
        { name: { contains: search } }, { email: { contains: search } },
        { phone: { contains: search } }, { serviceTitle: { contains: search } },
        { serviceSlug: { contains: search } },
      ] } : {}),
    };
    const orderBy = { [query.sortBy || 'createdAt']: query.sortOrder || 'desc' } as Prisma.ServiceEnquiryOrderByWithRelationInput;
    const [enquiries, total] = await this.prisma.$transaction([
      this.prisma.serviceEnquiry.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit }),
      this.prisma.serviceEnquiry.count({ where }),
    ]);
    return { status: 200, enquiries, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async getServiceEnquiry(id: string) {
    const enquiry = await this.findServiceEnquiry(id);
    if (enquiry.status === ContactSubmissionStatus.new) {
      return { status: 200, enquiry: await this.prisma.serviceEnquiry.update({ where: { id: enquiry.id }, data: { status: ContactSubmissionStatus.read } }) };
    }
    return { status: 200, enquiry };
  }

  async updateServiceEnquiryStatus(id: string, dto: UpdateContactSubmissionStatusDto) {
    const current = await this.findServiceEnquiry(id);
    const enquiry = await this.prisma.serviceEnquiry.update({ where: { id: current.id }, data: { status: dto.status } });
    return { status: 200, message: `Service enquiry marked as ${dto.status}`, enquiry };
  }

  async deleteServiceEnquiry(id: string) {
    const current = await this.findServiceEnquiry(id);
    await this.prisma.serviceEnquiry.update({ where: { id: current.id }, data: { deletedAt: new Date() } });
    return { status: 200, message: 'Service enquiry deleted successfully' };
  }

  async list(query: ListContactSubmissionsDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const where: Prisma.ContactSubmissionWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(search ? { OR: [
        { name: { contains: search } }, { email: { contains: search } },
        { phone: { contains: search } }, { subject: { contains: search } },
      ] } : {}),
    };
    const orderBy = { [query.sortBy || 'createdAt']: query.sortOrder || 'desc' } as Prisma.ContactSubmissionOrderByWithRelationInput;
    const [communications, total] = await this.prisma.$transaction([
      this.prisma.contactSubmission.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit }),
      this.prisma.contactSubmission.count({ where }),
    ]);
    return { status: 200, communications, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async getOne(id: string) {
    const communication = await this.findOne(id);
    if (communication.status === ContactSubmissionStatus.new) {
      return { status: 200, communication: await this.prisma.contactSubmission.update({ where: { id: communication.id }, data: { status: ContactSubmissionStatus.read } }) };
    }
    return { status: 200, communication };
  }

  async updateStatus(id: string, dto: UpdateContactSubmissionStatusDto) {
    const current = await this.findOne(id);
    const communication = await this.prisma.contactSubmission.update({ where: { id: current.id }, data: { status: dto.status } });
    return { status: 200, message: `Communication marked as ${dto.status}`, communication };
  }

  async delete(id: string) {
    const current = await this.findOne(id);
    await this.prisma.contactSubmission.update({ where: { id: current.id }, data: { deletedAt: new Date() } });
    return { status: 200, message: 'Communication deleted successfully' };
  }

  private async findOne(value: string) {
    const isNumeric = /^\d+$/.test(value);
    const item = await this.prisma.contactSubmission.findFirst({ where: { deletedAt: null, ...(isNumeric ? { id: BigInt(value) } : { uuid: value }) } });
    if (!item) throw new NotFoundException('Communication not found');
    return item;
  }

  private async findServiceEnquiry(value: string) {
    const isNumeric = /^\d+$/.test(value);
    const item = await this.prisma.serviceEnquiry.findFirst({ where: { deletedAt: null, ...(isNumeric ? { id: BigInt(value) } : { uuid: value }) } });
    if (!item) throw new NotFoundException('Service enquiry not found');
    return item;
  }

  private plain(value: string, preserveLines = false) {
    const clean = this.decodeHtmlEntities(sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }));
    return preserveLines
      ? clean.replace(/\r\n?/g, '\n').replace(/[\t ]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
      : clean.replace(/\s+/g, ' ').trim();
  }

  private decodeHtmlEntities(value: string) {
    const named: Record<string, string> = {
      amp: '&', apos: "'", gt: '>', lt: '<', nbsp: ' ', quot: '"',
    };
    return value.replace(/&(#(?:x[\da-f]+|\d+)|amp|apos|gt|lt|nbsp|quot);/gi, (match, entity: string) => {
      if (entity.startsWith('#')) {
        const hexadecimal = entity[1]?.toLowerCase() === 'x';
        const codePoint = Number.parseInt(entity.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
        return Number.isFinite(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff
          ? String.fromCodePoint(codePoint)
          : match;
      }
      return named[entity.toLowerCase()] ?? match;
    });
  }

  private async getAdminEmail() {
    const setting = await this.prisma.setting.findUnique({ where: { key: 'site_settings' } });
    const data = setting?.value && typeof setting.value === 'object' && !Array.isArray(setting.value)
      ? setting.value as Record<string, any>
      : {};
    return data.footer?.email || data.header?.email || undefined;
  }
}
