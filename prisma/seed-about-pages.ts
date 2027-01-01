import type { CustomFieldType } from '@prisma/client';
import type { PrismaService } from './prisma.service';
import { rows, seedGroup } from './seed-careold';

const columns: [string, string, CustomFieldType][] = [
  ['title', 'Title', 'text'], ['text', 'Description', 'textarea'],
  ['icon', 'Icon class', 'text'], ['image', 'Photo', 'image'],
];

const pages = [
  {
    slug: 'promise4u-advantage',
    title: 'The Promise4u Advantage',
    heading: 'Why Choose Promise4u?',
    intro: 'Arrange personalised support with a local care contact and keep your family informed along the way.',
    image: 'about.webp',
    cards: [
      { title: 'Dedicated Care Manager', text: 'A consistent point of contact to organise visits and everyday support.', icon: 'icon-guidance' },
      { title: 'Emergency Coordination', text: 'Discuss emergency contacts, what help can be coordinated, and when it is available.', icon: 'icon-phone' },
      { title: 'Verified Care Professionals', text: 'Ask which screening and verification checks apply to the professionals supporting your family.', icon: 'icon-complete' },
      { title: 'Personalised Care Plans', text: 'Shape a care plan around your loved one’s routines, needs and preferences.', icon: 'icon-care' },
      { title: 'Healthcare Partner Network', text: 'Get help coordinating appointments with doctors, hospitals and diagnostic providers.', icon: 'icon-bandage' },
      { title: 'Connected Family Support', text: 'Agree how relatives receive updates, wherever they live.', icon: 'icon-speak' },
      { title: 'Emergency Membership Card', text: 'Keep key emergency contacts and relevant care details together with the member’s consent.', icon: 'icon-folder' },
      { title: 'Active Senior Community', text: 'Find opportunities for friendship, companionship and social activities.', icon: 'icon-people' },
    ],
  },
  {
    slug: 'who-we-care-for',
    title: 'Who We Care For',
    heading: 'Support for different needs and daily routines',
    intro: 'We help older adults and their families arrange practical care, whether family members are nearby or live far away.',
    image: 'service-4.webp',
    cards: [
      { title: 'Independent Senior Citizens', text: 'Keep familiar routines with occasional check-ins or practical help.', image: '/promise4u/images/care-audiences/independent.webp' },
      { title: 'Seniors Living Alone', text: 'Arrange regular visits, wellness calls and a plan for staying in touch.', image: '/promise4u/images/care-audiences/living-alone.webp' },
      { title: 'Parents of NRI and Outstation Families', text: 'Arrange local support and agree on updates that can be shared with family members who live away.', image: '/promise4u/images/care-audiences/families-abroad.webp' },
      { title: 'Seniors Recovering After Hospitalisation', text: 'Get practical help with follow-up visits, transport and settling back in at home.', image: '/promise4u/images/care-audiences/recovery.webp' },
      { title: 'Seniors Requiring Daily Assistance', text: 'Discuss support with everyday activities, errands and household routines.', image: '/promise4u/images/care-audiences/daily-assistance.webp' },
      { title: 'Seniors Seeking an Active Social Life', text: 'Explore companionship, group activities and opportunities to connect.', image: '/promise4u/images/care-audiences/social-life.webp' },
    ],
  },
];

export async function seedAboutPages(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const marker = 'promise4u_about_pages_reference_v2';
    if (await db.setting.findUnique({ where: { key: marker } })) return;

    const about = await db.page.findUniqueOrThrow({ where: { slug: 'about-us' } });
    const parent = await db.frontendMenu.findFirst({
      where: { pageId: about.id, parentId: null, status: 'active' },
    }) ?? await db.frontendMenu.create({ data: { type: 'page', pageId: about.id, title: 'About Us', sortOrder: 1 } });
    const last = await db.frontendMenu.aggregate({ where: { parentId: parent.id }, _max: { sortOrder: true } });

    const itemsField = 'care_about_page_items';
    const repeaterFields = rows(itemsField, 'Content items', columns, []).repeaterFields;
    await db.customField.updateMany({ where: { name: itemsField }, data: { repeaterFields } });

    for (const [index, { slug, title, heading, intro, image, cards }] of pages.entries()) {
      const featureImage = '/promise4u/images/' + image;
      const page = await db.page.upsert({
        where: { slug },
        create: {
          slug, title, heading, shortDescription: intro, description: '<p>' + intro + '</p>',
          featureImage, status: 'published', publishedAt: new Date(),
        },
        update: { heading, shortDescription: intro, description: '<p>' + intro + '</p>' },
      });
      const items = cards.map(card => ({
        title: card.title, text: card.text, icon: card.icon ?? '', image: card.image ?? '',
      }));
      await seedGroup(db, page.id, { name: 'About page content', fields: [
        { name: 'care_page_banner', label: 'Page banner', type: 'image', value: featureImage },
        rows(itemsField, 'Content items', columns, items),
        { name: 'care_about_page_cta_label', label: 'Button label', type: 'text', value: 'Book a Care Consultation' },
        { name: 'care_about_page_cta_link', label: 'Button link', type: 'text', value: '/contact-us' },
      ] }, 0);
      await db.pageCustomFieldValue.updateMany({
        where: { pageId: page.id, customField: { name: itemsField } },
        data: { value: items },
      });
      const existing = await db.frontendMenu.findFirst({ where: { parentId: parent.id, pageId: page.id } });
      if (!existing) await db.frontendMenu.create({
        data: { type: 'page', pageId: page.id, parentId: parent.id, title, sortOrder: (last._max.sortOrder ?? -1) + index + 1 },
      });
    }
    await db.setting.create({ data: { key: marker, value: true } });
  }, { timeout: 30000 });
}

export async function seedPartnerPage(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const marker = 'promise4u_partner_content_v1';
    if (await db.setting.findUnique({ where: { key: marker } })) return;

    const page = await db.page.findUniqueOrThrow({ where: { slug: 'partner-with-us' } });
    const previousIntro = '<p>We welcome enquiries from elder-care professionals, healthcare providers and community organisations interested in supporting older adults and their families.</p><p><a href="/contact-us">Contact Promise4u about a partnership</a>.</p>';
    if (page.description === previousIntro) {
      await db.page.update({ where: { id: page.id }, data: {
        description: '<p>Promise4u welcomes partners who can help older adults in South Kolkata access practical support, healthcare and opportunities to stay connected.</p>',
      } });
    }

    await seedGroup(db, page.id, { name: 'Partnership content', fields: [
      rows('care_about_page_items', 'Partnership opportunities', columns, [
        { title: 'Healthcare and diagnostic providers', text: 'Discuss referrals, appointment coordination, diagnostic bookings and follow-up support after hospital visits.', icon: 'icon-bandage' },
        { title: 'Home care and rehabilitation teams', text: 'Explore how your nursing, physiotherapy or home support services could fit into coordinated care arrangements.', icon: 'icon-care' },
        { title: 'Transport and accessibility providers', text: 'Help older adults get to appointments or find mobility equipment and practical home accessibility support.', icon: 'icon-location-pin' },
        { title: 'Community and senior groups', text: 'Collaborate on companionship, accessible outings, social activities and opportunities for older adults to connect.', icon: 'icon-people' },
      ]),
      { name: 'care_partner_enquiry_heading', label: 'Enquiry heading', type: 'text', value: 'Tell us how you’d like to collaborate' },
      { name: 'care_partner_enquiry_copy', label: 'Enquiry guidance', type: 'textarea', value: 'Include your organisation’s name, the services you offer, the areas you cover and a contact person. We can then discuss how referrals, scheduling and family communication might work.' },
      { name: 'care_about_page_cta_label', label: 'Button label', type: 'text', value: 'Send a Partnership Enquiry' },
      { name: 'care_about_page_cta_link', label: 'Button link', type: 'text', value: '/contact-us?topic=partnership#contact-form' },
    ] }, 0);

    await db.setting.create({ data: { key: marker, value: true } });
  });
}
