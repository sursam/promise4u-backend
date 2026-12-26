import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ServiceStatus } from '@prisma/client';
import sanitizeHtml from 'sanitize-html';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateFaqDto, CreatePartnerDto, ListContentDto, UpdateFaqDto, UpdatePartnerDto } from './content-management.dto';

@Injectable()
export class ContentManagementService {
  constructor(private readonly prisma: PrismaService) {}
  async partners(query: ListContentDto) {
    const where: Prisma.TrustedPartnerWhereInput = { deletedAt: null, ...(query.status ? { status: query.status } : {}), ...(query.search ? { name: { contains: query.search } } : {}) };
    const [partners, total] = await this.prisma.$transaction([this.prisma.trustedPartner.findMany({ where, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }], skip: (query.page - 1) * query.limit, take: query.limit }), this.prisma.trustedPartner.count({ where })]);
    return { status: 200, partners, meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
  }
  async createPartner(dto: CreatePartnerDto) { return { status: 201, message: 'Trusted partner created successfully', partner: await this.prisma.trustedPartner.create({ data: dto }) }; }
  async updatePartner(id: string, dto: UpdatePartnerDto) { const partner = await this.findPartner(id); return { status: 200, message: 'Trusted partner updated successfully', partner: await this.prisma.trustedPartner.update({ where: { id: partner.id }, data: dto }) }; }
  async deletePartner(id: string) { const partner = await this.findPartner(id); await this.prisma.trustedPartner.update({ where: { id: partner.id }, data: { deletedAt: new Date() } }); return { status: 200, message: 'Trusted partner deleted successfully' }; }
  async faqs(query: ListContentDto, service?: string) {
    let serviceId: bigint | undefined;
    if (service) serviceId = (await this.prisma.service.findFirst({ where: { deletedAt: null, OR: [{ slug: service }, ...( /^\d+$/.test(service) ? [{ id: BigInt(service) }] : [])] }, select: { id: true } }))?.id;
    const where: Prisma.FaqWhereInput = { deletedAt: null, ...(query.status ? { status: query.status } : {}), ...(query.search ? { question: { contains: query.search } } : {}), ...(service ? { OR: [{ serviceId }, { serviceId: null }] } : {}) };
    const [faqs, total] = await this.prisma.$transaction([this.prisma.faq.findMany({ where, include: { service: { select: { id: true, title: true, slug: true } } }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }], skip: (query.page - 1) * query.limit, take: query.limit }), this.prisma.faq.count({ where })]);
    return { status: 200, faqs, meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
  }
  async createFaq(dto: CreateFaqDto) { return { status: 201, message: 'FAQ created successfully', faq: await this.prisma.faq.create({ data: { question: dto.question, answer: sanitizeHtml(dto.answer), serviceId: dto.serviceId ? BigInt(dto.serviceId) : null, sortOrder: dto.sortOrder, status: dto.status } }) }; }
  async updateFaq(id: string, dto: UpdateFaqDto) { const faq = await this.findFaq(id); return { status: 200, message: 'FAQ updated successfully', faq: await this.prisma.faq.update({ where: { id: faq.id }, data: this.faqData(dto) }) }; }
  async deleteFaq(id: string) { const faq = await this.findFaq(id); await this.prisma.faq.update({ where: { id: faq.id }, data: { deletedAt: new Date() } }); return { status: 200, message: 'FAQ deleted successfully' }; }
  private faqData(dto: UpdateFaqDto): Prisma.FaqUncheckedUpdateInput { return { ...(dto.question !== undefined ? { question: dto.question } : {}), ...(dto.answer !== undefined ? { answer: sanitizeHtml(dto.answer) } : {}), ...(dto.serviceId !== undefined ? { serviceId: dto.serviceId ? BigInt(dto.serviceId) : null } : {}), ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}), ...(dto.status !== undefined ? { status: dto.status } : {}) }; }
  private async findPartner(id: string) { const item = await this.prisma.trustedPartner.findFirst({ where: { deletedAt: null, ...(/^\d+$/.test(id) ? { id: BigInt(id) } : { uuid: id }) } }); if (!item) throw new NotFoundException('Trusted partner not found'); return item; }
  private async findFaq(id: string) { const item = await this.prisma.faq.findFirst({ where: { deletedAt: null, ...(/^\d+$/.test(id) ? { id: BigInt(id) } : { uuid: id }) } }); if (!item) throw new NotFoundException('FAQ not found'); return item; }
}
