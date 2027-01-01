import type { Prisma } from '@prisma/client';
import type { PrismaService } from './prisma.service';
import { rows, seedGroup } from './seed-careold';

const sharedFeatures = [
  'Emergency coordination, subject to availability',
  'Healthcare coordination',
  'Family communication',
  'Emergency membership card',
];

const memberships = [
  ['amora', 'Amora', '2999', '4999', '8999', 'Essential Care', 'Everyday support for independent seniors.', '1 Care Manager visit per month', '1 wellness call per week'],
  ['apna', 'Apna', '7999', '14999', '27999', 'Assisted Care', 'Regular help with daily well-being.', '2 Care Manager visits per month', '2 wellness calls per week'],
  ['sathi', 'Sathi', '15999', '29999', '54999', 'Advanced Care', 'More frequent support for seniors who need it.', '1 Care Manager visit per week', '3 wellness calls per week'],
  ['varosa-365', 'Varosa 365', '32999', '55999', '99999', 'Premium Comprehensive Care', 'Ongoing support for seniors and their families.', '2 Care Manager visits per week', 'Daily wellness calls'],
].map(([id, title, quarterlyPrice, halfYearlyPrice, yearlyPrice, careLevel, summary, visits, calls], sortOrder) => ({
  id, title, quarterlyPrice, halfYearlyPrice, yearlyPrice, sortOrder, careLevel, summary,
  points: [visits, calls, ...sharedFeatures].join('\n'), href: '/contact-us', status: 'active',
}));

const legacyPlans = new Map([
  ['Family Membership', '/services/family-membership'],
  ['Senior Citizen Annual Care Plan', '/services/annual-care-plan'],
  ['NRI Parents Care', '/services/nri-parents-care'],
]);

const planLabel = 'Explore Your Options';
const terms = '<h3>Membership terms</h3><ul>' +
  '<li>Benefits depend on the membership selected and its service limits.</li>' +
  '<li>Nursing, caregivers, ambulance services, medicines, hospital costs and other third-party charges are billed separately unless included in your plan.</li>' +
  '<li>Qualified healthcare professionals deliver clinical services.</li>' +
  '<li>For a medical emergency, contact local emergency services directly. Promise4u can help coordinate support where available.</li>' +
  '<li>Availability depends on location and care partners.</li>' +
  '<li>We handle personal and medical information with appropriate consent.</li></ul>';

export async function seedPlans(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const page = await db.page.findFirst({ where: { slug: 'care-plans', deletedAt: null }, select: { id: true } });
    if (!page) return;

    await seedGroup(db, page.id, {
      name: 'Care plan listing',
      fields: [
        { name: 'care_plans_label', label: 'Section label', type: 'text', value: planLabel },
        { name: 'care_plans_terms', label: 'Membership terms', type: 'rich_text', value: terms },
        rows('care_plan_cards', 'Plan cards', [
          ['title', 'Title', 'textarea'],
          ['careLevel', 'Care level', 'text'],
          ['summary', 'Plan summary', 'textarea'],
          ['quarterlyPrice', 'Quarterly price', 'text'],
          ['halfYearlyPrice', 'Half-yearly price', 'text'],
          ['yearlyPrice', 'Yearly price', 'text'],
          ['period', 'Single billing period', 'text'],
          ['price', 'Single-period price', 'text'],
          ['points', 'Inclusions (one per line)', 'textarea'],
          ['href', 'Link path or URL', 'text'],
        ], memberships),
      ],
    }, 1);

    const marker = 'promise4u_memberships_v1';
    const record = await db.pageCustomFieldValue.findFirstOrThrow({
      where: { pageId: page.id, customField: { name: 'care_plan_cards' } },
      select: { id: true },
    });
    await db.$queryRaw`SELECT id FROM page_custom_field_values WHERE id = ${record.id} FOR UPDATE`;
    const featureMarker = 'promise4u_membership_features_v1';
    const [seeded, featuresSeeded] = await Promise.all([
      db.setting.findUnique({ where: { key: marker } }),
      db.setting.findUnique({ where: { key: featureMarker } }),
    ]);
    if (seeded && featuresSeeded) return;
    const { value } = await db.pageCustomFieldValue.findUniqueOrThrow({ where: { id: record.id } });
    const plans = Array.isArray(value) ? value : [];
    const existing = plans.flatMap(plan => {
      if (!plan || typeof plan !== 'object' || Array.isArray(plan)) return [];
      if (!seeded && typeof plan.title === 'string' && legacyPlans.has(plan.title) && legacyPlans.get(plan.title) === plan.href) {
        return [{ ...plan, status: 'inactive' }];
      }
      const defaults = !featuresSeeded && memberships.find(item => item.id === plan.id);
      if (!defaults) return [plan];
      return [{
        ...plan,
        careLevel: plan.careLevel || defaults.careLevel,
        summary: plan.summary || defaults.summary,
        points: (typeof plan.points === 'string' && plan.points.trim()) ? plan.points : defaults.points,
      }];
    });
    const newPlans = seeded ? [] : memberships.filter(plan => !existing.some(item => item.title === plan.title));
    await db.pageCustomFieldValue.update({
      where: { id: record.id }, data: { value: [...existing, ...newPlans] as Prisma.InputJsonArray },
    });
    if (!seeded) await db.setting.create({ data: { key: marker, value: true } });
    if (!featuresSeeded) await db.setting.create({ data: { key: featureMarker, value: true } });
  }, { isolationLevel: 'ReadCommitted' });
}
