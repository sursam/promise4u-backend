import type { Prisma } from '@prisma/client';
import type { PrismaService } from './prisma.service';
import { rows, seedGroup } from './seed-careold';

const samplePlans = [
  {
    title: 'Family Membership', period: 'Monthly', price: '4999',
    points: 'Discuss recurring caregiver visits\nAgree on family update frequency\nConfirm included coordination and support',
    href: '/services/family-membership',
  },
  {
    title: 'Senior Citizen Annual Care Plan', period: 'Annual', price: '49999',
    points: 'Plan scheduled visits for the year\nDiscuss coordination and family updates\nConfirm inclusions and service limits',
    href: '/services/annual-care-plan',
  },
  {
    title: 'NRI Parents Care', period: 'Flexible', price: '7999',
    points: 'Discuss regular visits and check-ins\nStay informed when living away\nAgree how care information is shared',
    href: '/services/nri-parents-care',
  },
];
const planLabel = 'Explore Your Options';

export async function seedPlans(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const page = await db.page.findFirst({ where: { slug: 'care-plans', deletedAt: null }, select: { id: true } });
    if (!page) return;

    await seedGroup(db, page.id, {
      name: 'Care plan listing',
      fields: [
        { name: 'care_plans_label', label: 'Section label', type: 'text', value: planLabel },
        rows('care_plan_cards', 'Plan cards', [
          ['title', 'Title', 'textarea'],
          ['period', 'Plan period', 'text'],
          ['price', 'Price in INR or enquiry label', 'text'],
          ['points', 'Inclusions (one per line)', 'textarea'],
          ['href', 'Link path or URL', 'text'],
        ], samplePlans),
      ],
    }, 1);
    await db.pageCustomFieldValue.updateMany({
      where: { pageId: page.id, customField: { name: 'care_plans_label' }, value: { equals: 'Care plans' } },
      data: { value: planLabel },
    });

    const marker = 'promise4u_sample_plan_prices_v1';
    const record = await db.pageCustomFieldValue.findFirstOrThrow({
      where: { pageId: page.id, customField: { name: 'care_plan_cards' } },
      select: { id: true },
    });
    await db.$queryRaw`SELECT id FROM page_custom_field_values WHERE id = ${record.id} FOR UPDATE`;
    if (await db.setting.findUnique({ where: { key: marker } })) return;
    const { value } = await db.pageCustomFieldValue.findUniqueOrThrow({ where: { id: record.id } });

    if (Array.isArray(value)) {
      let changed = false;
      const plans = value.map(plan => {
        if (!plan || typeof plan !== 'object' || Array.isArray(plan) || plan.price !== 'Enquire') return plan;
        const sample = samplePlans.find(item => item.title === plan.title && item.href === plan.href);
        if (!sample) return plan;
        changed = true;
        return { ...plan, price: sample.price };
      });
      if (changed) {
        await db.pageCustomFieldValue.update({ where: { id: record.id }, data: { value: plans as Prisma.InputJsonArray } });
      }
    }
    await db.setting.create({ data: { key: marker, value: true } });
  }, { isolationLevel: 'ReadCommitted' });
}
