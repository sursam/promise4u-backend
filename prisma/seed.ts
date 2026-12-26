import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { PrismaService } from './prisma.service';
import { COUNTRY_CODES, countryName } from './country-data';
import { ensureSeedMenu } from './seed-menu-record';
import { faqs, pages, services } from './promise4u-content';
import { seedCareold, seedCarePlanFields } from './seed-careold';
import { seedPlans } from './seed-plans';
import { seedServiceDetails } from './seed-service-details';

const prisma = new PrismaService();
const marker = 'promise4u_content_seed_v1';
const legacyServices = ['what-is-lorem-ipsum', 'port-vessel-discharge', 'abnormal-sensitive-cargo', 'technical-transport-services'];

async function seedContent() {
  return prisma.$transaction(async (db) => {
    if (await db.setting.findUnique({ where: { key: marker } })) return;
    const copied = await db.service.count({ where: { slug: { in: legacyServices } } });
    const now = new Date();
    if (copied) {
      await db.page.updateMany({ where: { slug: { in: ['/', 'fleet-capabilities', 'sustainability', 'insights'] } }, data: { status: 'draft', deletedAt: now } });
      await db.service.updateMany({ where: { slug: { in: legacyServices } }, data: { status: 'inactive', deletedAt: now } });
      await db.location.updateMany({ where: { deletedAt: null }, data: { status: 'inactive', deletedAt: now } });
      await db.faq.updateMany({ where: { deletedAt: null }, data: { status: 'inactive', deletedAt: now } });
      await db.trustedPartner.updateMany({ where: { deletedAt: null }, data: { status: 'inactive', deletedAt: now } });
      await db.testimonial.updateMany({ where: { deletedAt: null }, data: { status: 'inactive', deletedAt: now } });
      await db.contactSubmission.updateMany({ where: { deletedAt: null }, data: { deletedAt: now } });
      await db.serviceEnquiry.updateMany({ where: { serviceSlug: { in: legacyServices }, deletedAt: null }, data: { deletedAt: now } });
      // Field values remain available in the database for the copied content.
      await db.customFieldGroup.updateMany({ where: { deletedAt: null }, data: { status: 'inactive', deletedAt: now } });
      await db.customField.updateMany({ where: { status: 'active' }, data: { status: 'inactive' } });
      await db.frontendMenu.updateMany({ data: { status: 'inactive' } });
    }
    await db.menu.updateMany({ where: { slug: 'frontend-menu-management' }, data: { display: true } });
    await db.menu.updateMany({
      where: { OR: [{ slug: { startsWith: 'calculator-' } }, { slug: { in: ['rate-calculator', 'fleet-capability-management', 'fleet-capabilities', 'transport-library', 'counter-settings'] } }] },
      data: { isActive: false, display: false },
    });

    for (const { slug, ...page } of pages) {
      const data = { ...page, metaTitle: null, metaKeywords: null, ogImage: null, metaDescription: page.shortDescription, robotsIndex: 'index' as const, status: 'published' as const, publishedAt: now, deletedAt: null };
      await db.page.upsert({ where: { slug }, update: copied ? data : {}, create: { ...data, slug } });
    }
    for (const [index, [slug, title, shortDescription, description, showHome]] of services.entries()) {
      await db.service.upsert({ where: { slug }, update: {}, create: { slug, title, shortDescription, description, showHome, featureImage: '/promise4u/images/service-' + (index + 1) + '.webp' } });
    }
    const india = await db.country.upsert({ where: { iso2: 'IN' }, update: {}, create: { iso2: 'IN', name: countryName('IN') } });
    for (const [slug, title] of [['kolkata', 'Kolkata'], ['sonarpur', 'Sonarpur'], ['garia', 'Garia'], ['narendrapur', 'Narendrapur']]) {
      const description = '<p>Contact Promise4u with your PIN code and the kind of care you need to confirm availability in ' + title + '.</p>';
      await db.location.upsert({ where: { slug }, update: {}, create: { slug, title, description, countryId: india.id } });
    }
    for (const [sortOrder, [question, answer]] of faqs.entries()) {
      await db.faq.create({ data: { question, answer: '<p>' + answer + '</p>', sortOrder } });
    }
    const navigation = [['Home', 'home'], ['About Us', 'about-us'], ['Services', 'services'], ['Care Plans', 'care-plans'], ['FAQ', 'faq'], ['Contact', 'contact-us']];
    for (const [sortOrder, [title, slug]] of navigation.entries()) {
      const page = await db.page.findUniqueOrThrow({ where: { slug }, select: { id: true } });
      await db.frontendMenu.create({ data: { title, type: 'page', pageId: page.id, sortOrder } });
    }
    const area = 'Kolkata, Sonarpur & nearby areas';
    const value = {
      header: { address: area, email: '', phone: '', siteLogo: '/promise4u/images/logo.webp', siteLogoAlt: 'Promise4u Elder Care' },
      footer: { title: 'Promise4u Elder Care', description: '<p>Practical elder care and family coordination in Kolkata, Sonarpur and nearby areas.</p>', copyright: '', address: area, email: '', phone: '', footerLogo: '/promise4u/images/logo.webp' },
      pages: { defaultBanner: '/promise4u/images/page-header.webp' },
    };
    await db.setting.upsert({ where: { key: 'site_settings' }, create: { key: 'site_settings', value }, update: copied ? { value } : {} });
    for (const key of ['social_settings', 'counter_settings']) {
      await db.setting.upsert({ where: { key }, create: { key, value: [] }, update: copied ? { value: [] } : {} });
    }
    await db.setting.create({ data: { key: marker, value: true } });
    console.log('Seeded Promise4u website content.');
  }, { timeout: 30000 });
}

const menus = [
  { slug: 'dashboard', name: 'Dashboard', link: 'dashboard', icon: 'dashboard', actions: ['view'] },
  { slug: 'users', name: 'Users', link: 'users', icon: 'group' },
  { slug: 'cms', name: 'CMS', link: '#', icon: 'description', actions: [], children: [
    { slug: 'pages', name: 'Pages', link: 'cms/pages', icon: 'description' },
  ] },
  { slug: 'modules', name: 'Modules', link: '#', icon: 'apps', actions: [], children: [
    { slug: 'services', name: 'Services', link: 'services', icon: 'volunteer_activism' },
    { slug: 'plans-management', name: 'Plans Management', link: 'plans', icon: 'credit_card', actions: ['view', 'add', 'edit'] },
    { slug: 'chatbot-knowledge', name: 'Chatbot Knowledge Library', link: 'chatbot-knowledge', icon: 'library_books', actions: ['view', 'add', 'edit'] },
    { slug: 'locations', name: 'Care Areas', link: 'locations', icon: 'location_on' },
    { slug: 'testimonials', name: 'Testimonials', link: 'testimonials', icon: 'format_quote' },
    { slug: 'trusted-partners', name: 'Trusted Partners', link: 'trusted-partners', icon: 'handshake' },
    { slug: 'faq-management', name: 'FAQ Management', link: 'faqs', icon: 'help' },
    { slug: 'custom-field-management', name: 'Custom Field Management', link: '#', icon: 'dynamic_form', actions: [], children: [
      { slug: 'custom-field-groups', name: 'Custom Field Groups', link: 'custom-field-groups' },
      { slug: 'custom-fields', name: 'Custom Fields', link: 'custom-fields' },
    ] },
    { slug: 'contact', name: 'Contact', link: '#', icon: 'mail', actions: [], children: [
      { slug: 'communication', name: 'Communications', link: 'contact/communication', icon: 'mail' },
    ] },
  ] },
  { slug: 'settings', name: 'Settings', link: '#', icon: 'settings', actions: [], children: [
    { slug: 'roles-permissions', name: 'Roles & Permissions', link: 'settings/role/list' },
    { slug: 'site-settings', name: 'Site Settings', link: 'settings/site-settings' },
    { slug: 'socials', name: 'Socials', link: 'settings/socials' },
    { slug: 'menu-management', name: 'Menu Management', link: 'settings/menus' },
    { slug: 'frontend-menu-management', name: 'Frontend Menu Management', link: 'settings/frontend-menus' },
  ] },
];

type MenuDefinition = { slug: string; name: string; link: string; icon?: string; actions?: string[]; children?: MenuDefinition[] };

async function seedMenus(items: MenuDefinition[], parentId: bigint | null = null) {
  for (const [order, { children, ...definition }] of items.entries()) {
    const menu = await ensureSeedMenu(prisma, { ...definition, isActive: true, display: true }, definition.slug, parentId, order);
    if (children) await seedMenus(children, menu.id);
  }
}

async function seedAdmin() {
  for (const [name, rolePrefix] of [['Super Admin', 'sup'], ['Admin', 'adm'], ['Manager', 'man'], ['Team Lead', 'tml'], ['Employee', 'emp']]) {
    await prisma.role.upsert({ where: { name }, update: {}, create: { name, rolePrefix, isSystem: true } });
  }
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email && !password) return;
  if (!email || !password || password.length < 12) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (at least 12 characters).');
  const role = await prisma.role.findUniqueOrThrow({ where: { name: 'Super Admin' } });
  const user = await prisma.user.upsert({
    where: { email }, update: {},
    create: {
      uuid: randomUUID(), name: 'Super Admin', email, password: await bcrypt.hash(password, 12),
      isEmailVerified: true, emailVerifiedAt: new Date(), setupComplete: true, status: 1,
      profile: { create: {} },
    },
  });
  await prisma.userRole.upsert({ where: { userId_roleId: { userId: user.id, roleId: role.id } }, update: {}, create: { userId: user.id, roleId: role.id } });
}

async function main() {
  const databaseName = new URL(process.env.DATABASE_URL || '').pathname.slice(1);
  if (!/^promise4u(?:_[a-z0-9]+)*$/i.test(databaseName)) throw new Error('Use a dedicated promise4u database to seed this project.');
  await seedContent();
  await seedCareold(prisma);
  await seedCarePlanFields(prisma);
  await seedPlans(prisma);
  await seedServiceDetails(prisma);
  await seedMenus(menus);
  await prisma.menu.updateMany({
    where: { slug: 'plans-management', actions: { equals: ['view', 'edit'] } },
    data: { actions: ['view', 'add', 'edit'] },
  });
  await seedAdmin();
  for (const iso2 of COUNTRY_CODES) {
    await prisma.country.upsert({ where: { iso2 }, update: {}, create: { iso2, name: countryName(iso2) } });
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
