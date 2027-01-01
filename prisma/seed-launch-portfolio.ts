import type { Prisma } from '@prisma/client';
import type { PrismaService } from './prisma.service';
import { rows, seedGroup } from './seed-careold';

const portfolio = [
  ['elder-care-wellness', 'Elder Care & Wellness Management', 5, 'Arrange regular check-ins and discuss a care plan that supports everyday independence.', 'Care manager coordination, home visits, wellness calls, medicine reminders and family updates.'],
  ['nri-parents-care', 'NRI & Outstation Parents Care', 1, 'Arrange local support for your parents when you live far away.', 'Discuss scheduled visits, family communication, appointment coordination, and what a care report can include.'],
  ['emergency-coordination', 'Emergency Assistance', 3, 'Discuss practical arrangements for emergencies, including hospital and family coordination.', 'Ask about coverage, ambulance coordination and notifying family. For an immediate emergency, call local emergency services.'],
  ['home-healthcare-nursing', 'Home Healthcare & Nursing', 5, 'Ask about partner-led healthcare at home.', 'Discuss availability of nursing, attendants, doctor visits, physiotherapy, post-hospital care and equipment arrangements.'],
  ['hospital-assistance', 'Hospital & Medical Companion', 6, 'Arrange practical support for appointments, hospital visits and discharge.', 'Discuss booking, accompaniment, transport coordination and help organising relevant documents.'],
  ['preventive-healthcare-diagnostics', 'Preventive Healthcare & Diagnostics', 6, 'Ask about coordinating check-ups and diagnostics with qualified providers.', 'Discuss test booking, home sample collection, provider-led screening, consultations and organising reports.'],
  ['daily-living-assistance', 'Daily Living & Lifestyle Assistance', 2, 'Explore practical help with everyday routines and errands.', 'Ask about shopping, medicine collection, bank visits, household arrangements, transport and help using digital services.'],
  ['companionship-wellbeing', 'Companionship & Emotional Well-being', 4, 'Make time for conversation, hobbies and social connection.', 'Discuss companionship visits, reading, recreational activities and referral to qualified support where available.'],
  ['senior-happiness-club', 'Promise4u Senior Happiness Club', 7, 'Explore opportunities for older adults to connect and spend time together.', 'Ask about gatherings, celebrations, wellness activities, games and outings.'],
  ['senior-travel-outings', 'Senior Citizen Travel & Outings', 4, 'Ask about organised outings suited to older adults’ mobility and comfort.', 'Discuss day trips, group travel, pilgrimage options, transport and companion arrangements.'],
  ['home-safety-assisted-living', 'Home Safety & Assisted Living Support', 8, 'Discuss practical ways to make everyday life at home more comfortable.', 'Ask about home safety assessments, bathroom accessibility, mobility equipment and emergency contact planning.'],
] as const;

const auxiliary = ['family-membership', 'annual-care-plan', 'verified-caregiver-support', 'digital-family-dashboard', 'medical-companion-card'];
const sitePages = [
  { slug: 'senior-happiness-club', title: 'Senior Happiness Club', heading: 'Connect, share and spend time together', description: '<p>Explore opportunities for older adults to meet people, enjoy recreational activities and take part in celebrations. Contact us to ask about upcoming gatherings and outings.</p><p><a href="/services/senior-happiness-club">Explore the club</a> or <a href="/contact-us">ask about availability</a>.</p>' },
  { slug: 'partner-with-us', title: 'Partner With Us', heading: 'Support older adults together', description: '<p>We welcome enquiries from elder-care professionals, healthcare providers and community organisations interested in supporting older adults and their families.</p><p><a href="/contact-us">Contact Promise4u about a partnership</a>.</p>' },
];

const advantages = [
  ['Care coordination', 'Agree on a point of contact for your family.', 'icon-guidance'],
  ['Emergency planning', 'Discuss contacts, coverage and coordination options in advance.', 'icon-phone'],
  ['Caregiver screening', 'Ask which screening checks apply to your proposed caregiver.', 'icon-care'],
  ['Personalised support', 'Discuss the options that fit your family’s needs.', 'icon-support'],
  ['Healthcare coordination', 'Ask about appointments and qualified care partners.', 'icon-guidance'],
  ['Family updates', 'Agree what information to share and who receives it.', 'icon-controls'],
  ['Emergency contact card', 'Discuss essential contacts and the cardholder’s preferences.', 'icon-value'],
  ['Social connection', 'Explore companionship and community activities.', 'icon-emotion'],
];
const steps = [
  ['Request a consultation', 'Tell us what your family is looking for.', 'icon-phone'],
  ['Discuss care needs', 'Share routines, preferences and practical support requirements.', 'icon-care'],
  ['Compare memberships', 'Review Amora, Apna, Sathi and Varosa 365.', 'icon-value'],
  ['Meet your care contact', 'Agree who coordinates visits and updates.', 'icon-support'],
  ['Stay in touch', 'Review your arrangements as needs change.', 'icon-elderly'],
];

export async function seedLaunchPortfolio(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const marker = 'promise4u_launch_portfolio_v1';
    if (await db.setting.findUnique({ where: { key: marker } })) return;

    for (const [index, [slug, title, image, shortDescription, details]] of portfolio.entries()) {
      const current = await db.service.findUnique({ where: { slug } });
      const description = '<p>' + details + '</p>';
      const data = { title, heading: title, shortDescription, description, showHome: index < 6 };
      if (current && !current.deletedAt) {
        await db.service.update({ where: { slug }, data });
      } else if (!current) {
        await db.service.create({ data: { slug, ...data, featureImage: '/promise4u/images/service-' + image + '.webp' } });
      }
    }
    await db.page.updateMany({ where: { slug: 'home', deletedAt: null }, data: { heading: 'Compassionate Care.\nTrusted Support.\nPeace of Mind.' } });
    await db.page.updateMany({ where: { slug: 'care-plans', deletedAt: null }, data: { title: 'Membership Plans', heading: 'Choose the right care for your loved ones', description: '<p>Compare four memberships for different levels of elder care, companionship and family support.</p>' } });
    for (const page of sitePages) {
      await db.page.upsert({ where: { slug: page.slug }, create: { ...page, status: 'published', publishedAt: new Date() }, update: {} });
    }

    const home = await db.page.findUniqueOrThrow({ where: { slug: 'home' } });
    const updates: Record<string, Prisma.InputJsonValue> = {
      care_why_heading: 'Why Choose Promise4u?',
      care_why_count: 11,
      care_why_count_label: 'Service Categories',
      care_why_cards: advantages.map(([title, text, icon]) => ({ title, text, icon })),
      care_steps: steps.map(([title, text, icon]) => ({ title, text, icon })),
      care_portfolio_cards: [0, 1, 4, 7, 8].map(index => {
        const [slug, title, image] = portfolio[index];
        return { title, category: 'Elder care', href: '/services/' + slug, image: '/promise4u/images/service-' + image + '.webp' };
      }),
      care_header_button: 'Book a Consultation',
      care_header_link: '/contact-us',
    };
    for (const [name, value] of Object.entries(updates)) {
      await db.pageCustomFieldValue.updateMany({ where: { pageId: home.id, customField: { name } }, data: { value } });
    }
    await seedGroup(db, home.id, { name: 'Care audiences and consultation', fields: [
      rows('care_audiences', 'Who we care for', [['title', 'Audience', 'text']], [
        'Independent seniors', 'Seniors living alone', 'Parents of families who live away',
        'Seniors returning home from hospital', 'Seniors who need daily assistance', 'Seniors seeking an active social life',
      ].map(title => ({ title }))),
      { name: 'care_closing_heading', label: 'Consultation heading', type: 'text', value: 'Care for your parents, wherever you live' },
      { name: 'care_closing_copy', label: 'Consultation description', type: 'textarea', value: 'Tell us what your loved ones need and discuss care, companionship and practical support with our team.' },
      { name: 'care_closing_button', label: 'Consultation button label', type: 'text', value: 'Book a Care Consultation' },
    ] }, 12);

    const menu = [
      ['home', 'Home'], ['about-us', 'About Us'], ['services', 'Our Services'],
      ['care-plans', 'Membership Plans'], ['senior-happiness-club', 'Senior Happiness Club'],
      ['partner-with-us', 'Partner With Us'], ['faq', 'FAQs'], ['contact-us', 'Contact Us'],
    ];
    for (const [sortOrder, [slug, title]] of menu.entries()) {
      const page = await db.page.findUniqueOrThrow({ where: { slug } });
      const existing = await db.frontendMenu.findFirst({ where: { pageId: page.id, parentId: null, status: 'active' } });
      const data = { title, sortOrder };
      const item = existing ? await db.frontendMenu.update({ where: { id: existing.id }, data })
        : await db.frontendMenu.create({ data: { ...data, type: 'page', pageId: page.id } });
      if (slug === 'care-plans') {
        for (const [sortOrder, title] of ['Amora', 'Apna', 'Sathi', 'Varosa 365'].entries()) {
          const url = '/care-plans#plan-' + title.toLowerCase().replace(/ /g, '-');
          const entry = await db.frontendMenu.findFirst({ where: { parentId: item.id, url } });
          if (!entry) await db.frontendMenu.create({ data: { title, type: 'custom_url', parentId: item.id, sortOrder, url } });
        }
      }
    }
    await db.setting.create({ data: { key: marker, value: true } });
  }, { timeout: 30000 });
}

export async function seedPortfolioMenu(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const marker = 'promise4u_service_menu_v1';
    if (await db.setting.findUnique({ where: { key: marker } })) return;
    const parent = await db.frontendMenu.findFirst({
      where: { page: { slug: 'services' }, parentId: null, status: 'active' },
    });
    if (!parent) return;
    for (const [sortOrder, [slug, title]] of portfolio.entries()) {
      const url = '/services/' + slug;
      const existing = await db.frontendMenu.findFirst({ where: { parentId: parent.id, url } });
      const data = { title, sortOrder };
      if (existing) await db.frontendMenu.update({ where: { id: existing.id }, data });
      else await db.frontendMenu.create({ data: { ...data, type: 'custom_url', url, parentId: parent.id } });
    }
    await db.setting.create({ data: { key: marker, value: true } });
  });
}

export async function seedRetiredServices(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const marker = 'promise4u_retired_services_v1';
    if (await db.setting.findUnique({ where: { key: marker } })) return;

    await db.service.updateMany({
      where: { slug: { in: auxiliary }, deletedAt: null },
      data: { status: 'inactive', showHome: false },
    });
    await db.frontendMenu.updateMany({
      where: { url: { in: auxiliary.map(slug => '/services/' + slug) } },
      data: { status: 'inactive' },
    });

    const roleFields = await db.pageCustomFieldValue.findMany({
      where: { customField: { name: { in: ['care_team_cards', 'care_about_roles'] } } },
      select: { id: true, value: true },
    });
    for (const { id, value } of roleFields) {
      if (!Array.isArray(value) || !value.some(isRetiredCaregiverLink)) continue;
      const updated = value.map(row =>
        isRetiredCaregiverLink(row) ? { ...row, href: '/services/elder-care-wellness' } : row,
      );
      await db.pageCustomFieldValue.update({
        where: { id },
        data: { value: updated as Prisma.InputJsonArray },
      });
    }
    await db.setting.create({ data: { key: marker, value: true } });
  });
}

function isRetiredCaregiverLink(row: Prisma.JsonValue): row is Prisma.JsonObject {
  return row !== null && typeof row === 'object' && !Array.isArray(row)
    && row.href === '/services/verified-caregiver-support';
}
