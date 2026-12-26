import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { canonicalPermissionKey, menuSubject } from '../menu/menu-actions';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(user: { id: bigint; status: number }, days = 30) {
    if (![7, 30, 90].includes(days)) throw new BadRequestException('Choose 7, 30 or 90 days');
    if (user.status !== 1) throw new ForbiddenException('Active administrator required');
    const [roles, menus] = await Promise.all([
      this.prisma.userRole.findMany({ where: { userId: user.id, role: { isActive: true } }, include: { role: { include: { permissions: { include: { permission: true } } } } } }),
      this.prisma.menu.findMany({ where: { isActive: true }, select: { slug: true, actions: true } }),
    ]);
    const superAdmin = roles.some(row => row.role.name === 'Super Admin');
    const permissions = new Set(roles.flatMap(row => row.role.permissions.map(({ permission }) => canonicalPermissionKey(`${permission.action}:${permission.subject}`))));
    const can = (subject: string) => superAdmin || (permissions.has('view:' + subject) && menus.some(menu => menuSubject(menu.slug) === subject && (!Array.isArray(menu.actions) || menu.actions.includes('view'))));
    if (!can('dashboard')) throw new ForbiddenException('Dashboard access required');

    const now = new Date();
    const since = new Date(now);
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - days + 1);
    const period = { deletedAt: null, createdAt: { gte: since, lte: now } };

    const data = await this.prisma.$transaction(async db => {
      const contentQueries = [
        { key: 'page-management', label: 'Website pages', href: '/cms/pages', count: () => db.page.count({ where: { deletedAt: null, status: 'published' } }) },
        { key: 'services', label: 'Care services', href: '/services', count: () => db.service.count({ where: { deletedAt: null, status: 'active' } }) },
        { key: 'locations', label: 'Care areas', href: '/locations', count: () => db.location.count({ where: { deletedAt: null, status: 'active' } }) },
        { key: 'faq-management', label: 'FAQs', href: '/faqs', count: () => db.faq.count({ where: { deletedAt: null, status: 'active' } }) },
        { key: 'testimonials', label: 'Testimonials', href: '/testimonials', count: () => db.testimonial.count({ where: { deletedAt: null, status: 'active' } }) },
      ];
      const content = await Promise.all(contentQueries.filter(item => can(item.key)).map(async ({ count, ...item }) => ({ ...item, active: await count() })));
      if (!can('communication')) return { content, communications: null };
      const recentSelect = { id: true, name: true, status: true, createdAt: true } as const;
      const recentQuery = { where: { deletedAt: null }, take: 5, orderBy: { createdAt: 'desc' as const } };
      const [messages, enquiries, newMessages, newEnquiries, latestMessages, latestEnquiries] = await Promise.all([
        db.contactSubmission.count({ where: period }),
        db.serviceEnquiry.count({ where: period }),
        db.contactSubmission.count({ where: { deletedAt: null, status: 'new' } }),
        db.serviceEnquiry.count({ where: { deletedAt: null, status: 'new' } }),
        db.contactSubmission.findMany({ ...recentQuery, select: { ...recentSelect, subject: true } }),
        db.serviceEnquiry.findMany({ ...recentQuery, select: { ...recentSelect, serviceTitle: true } }),
      ]);
      return { content, communications: { messages, enquiries, newMessages, newEnquiries, latestMessages, latestEnquiries } };
    });
    return { status: 200, data: { ...data, days, generatedAt: now.toISOString() } };
  }
}
