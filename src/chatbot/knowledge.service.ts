import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type ChatbotKnowledge } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { menuActions } from '../menu/menu-actions';

type Entry = Pick<ChatbotKnowledge, 'title' | 'content' | 'status'> & { sourceUrl?: string };

@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  async authorize(user: { id: bigint; status: number }, action: 'view' | 'add' | 'edit') {
    if (user.status !== 1) throw new ForbiddenException();
    const subject = 'chatbot-knowledge';
    const roles = await this.prisma.userRole.findMany({
      where: { userId: user.id, role: { isActive: true } },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });
    if (roles.some(({ role }) => role.name === 'Super Admin')) return;
    const menu = await this.prisma.menu.findUnique({ where: { slug: subject } });
    if (!menu?.isActive || !menuActions(menu).includes(action) ||
      !roles.some(({ role }) => role.permissions.some(({ permission }) => permission.subject === subject && permission.action === action))) {
      throw new ForbiddenException('You do not have permission to manage chatbot knowledge');
    }
  }

  async list() {
    return { entries: await this.prisma.chatbotKnowledge.findMany({ orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }] }) };
  }

  async save(dto: Entry, id?: string) {
    const sourceUrl = dto.sourceUrl || null;
    if (sourceUrl && !this.validSource(sourceUrl)) {
      throw new BadRequestException('Enter a website path or a valid HTTP(S) source URL.');
    }
    const data = { title: dto.title, content: dto.content, status: dto.status, sourceUrl };
    try {
      const entry = id
        ? await this.prisma.chatbotKnowledge.update({ where: { id }, data })
        : await this.prisma.chatbotKnowledge.create({ data });
      return { entry };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Knowledge entry not found');
      }
      throw error;
    }
  }

  private validSource(value: string) {
    if (/^\/(?![\/\\])[^\s\\]*$/u.test(value)) return true;
    if (!/^https?:\/\//i.test(value) || /[\s\\]/u.test(value)) return false;
    try {
      const parsed = new URL(value);
      return Boolean(parsed.hostname && !parsed.username && !parsed.password);
    } catch {
      return false;
    }
  }

  publishedMatches(terms: string[]) {
    if (!terms.length) return [];
    return this.prisma.chatbotKnowledge.findMany({
      where: {
        status: 'published',
        OR: terms.flatMap(term => [{ title: { contains: term } }, { content: { contains: term } }]),
      },
      select: { title: true, content: true, sourceUrl: true },
      orderBy: { updatedAt: 'desc' },
      take: 35,
    });
  }
}
