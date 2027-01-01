import type { PrismaService } from './prisma.service';
import { rows, seedGroup } from './seed-careold';

const steps = [
  {
    slug: 'book-an-initial-care-consultation',
    title: 'Book a Free Initial Consultation',
    image: 'service-2.webp',
    description: '<p>Tell us where your loved one lives and what prompted you to get in touch. Share the routines that matter to them and the kind of support they would welcome, such as check-ins, help with errands or someone to accompany them to appointments.</p><p>Let us know who should be involved in the conversation and the best way to reach you.</p><p><a href="/contact-us#contact-form">Request a care consultation</a></p>',
  },
  {
    slug: 'understand-your-care-needs',
    title: 'Discuss Your Care Needs',
    image: 'hero-2.webp',
    description: '<p>We’ll talk through your loved one’s daily routine, preferences and any practical challenges they would like help with. This is an opportunity to discuss visit frequency, mobility needs, appointments and any arrangements already in place.</p><p>We’ll also ask what updates your loved one is comfortable sharing and who should receive them.</p>',
  },
  {
    slug: 'choose-your-care-membership',
    title: 'Choose Your Membership',
    image: 'service-7.webp',
    description: '<p>Compare Amora, Apna, Sathi and Varosa 365 based on the level of support your loved one wants. Review the included Care Manager visits and wellness calls, and ask about the services available in your area.</p><p>Before deciding, confirm the billing period, plan inclusions and how to request additional support.</p><p><a href="/care-plans">Compare membership plans</a></p>',
  },
  {
    slug: 'meet-your-care-manager',
    title: 'Meet Your Care Manager',
    image: 'service-5.webp',
    description: '<p>Meet the person who will coordinate the arrangements you’ve agreed on. Go over the visit schedule, how to request a change and who to contact with day-to-day questions.</p><p>Agree on a convenient way to share updates with family members and review emergency contact details together.</p>',
  },
  {
    slug: 'stay-connected-with-ongoing-care',
    title: 'Stay Connected as Care Continues',
    image: 'hero-1.webp',
    description: '<p>Scheduled visits, wellness calls and agreed family updates help everyone stay informed. Tell your Care Manager when a routine changes or when the current arrangement could work better.</p><p>Review the plan together as needs change, so your loved one can stay involved in decisions about their care.</p>',
  },
];

export async function seedCareProcessGuides(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const menuMarker = 'promise4u_care_guides_menu_label_v1';
    if (!await db.setting.findUnique({ where: { key: menuMarker } })) {
      await db.frontendMenu.updateMany({
        where: {
          title: 'How Promise4u Works',
          OR: [{ page: { slug: 'articles' } }, { type: 'custom_url', url: '/articles' }],
        },
        data: { title: 'Care Guides' },
      });
      await db.setting.create({ data: { key: menuMarker, value: true } });
    }

    const bannerMarker = 'promise4u_care_guides_banner_v1';
    if (!await db.setting.findUnique({ where: { key: bannerMarker } })) {
      await db.page.updateMany({
        where: { slug: 'articles', title: 'How Promise4u Works' },
        data: { title: 'Care Guides' },
      });
      await db.setting.create({ data: { key: bannerMarker, value: true } });
    }

    const heading = 'Your care journey, step by step';
    const headingMarker = 'promise4u_care_guides_heading_v1';
    if (!await db.setting.findUnique({ where: { key: headingMarker } })) {
      await db.page.updateMany({
        where: { slug: 'articles', heading: 'How Promise4u Works' },
        data: { heading },
      });
      await db.setting.create({ data: { key: headingMarker, value: true } });
    }

    const marker = 'promise4u_care_process_guides_v1';
    if (await db.setting.findUnique({ where: { key: marker } })) return;

    const listing = await db.page.update({
      where: { slug: 'articles' },
      data: {
        title: 'Care Guides',
        heading,
        description: '<p>See what to expect from your first conversation through to scheduled support and family updates.</p>',
      },
    });

    for (const [index, { slug, title, image, description }] of steps.entries()) {
      await db.page.upsert({
        where: { slug },
        create: {
          slug, title, heading: title, description, shortDescription: 'Step ' + (index + 1),
          featureImage: '/promise4u/images/' + image,
          status: 'published', publishedAt: new Date(),
        },
        update: {},
      });
    }

    const field = rows('care_guide_links', 'Published guides', [['slug', 'CMS page slug', 'text']],
      steps.map(({ slug }) => ({ slug })));
    await seedGroup(db, listing.id, { name: 'Care guide listing', fields: [field] }, 1);
    await db.pageCustomFieldValue.updateMany({
      where: { pageId: listing.id, customField: { name: field.name } },
      data: { value: field.value },
    });
    await db.page.updateMany({
      where: { slug: 'how-promise4u-works' },
      data: { status: 'draft', publishedAt: null },
    });
    await db.frontendMenu.updateMany({
      where: { OR: [{ page: { slug: 'how-promise4u-works' } }, { type: 'custom_url', url: '/how-promise4u-works' }] },
      data: { status: 'inactive' },
    });

    const home = await db.page.findUniqueOrThrow({ where: { slug: 'home' } });
    for (const [name, value] of [
      ['care_articles_tagline', 'Step by step'],
      ['care_articles_heading', 'How Promise4u Works'],
      ['care_footer_articles', 'How Promise4u Works'],
    ]) {
      await db.pageCustomFieldValue.updateMany({
        where: { pageId: home.id, customField: { name } }, data: { value },
      });
    }

    await db.setting.create({ data: { key: marker, value: true } });
  }, { timeout: 30000 });
}
