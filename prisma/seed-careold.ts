import { CustomFieldType, Prisma } from '@prisma/client';
import type { PrismaService } from './prisma.service';

const images = '/careold/assets/images/';
const home = 'home';

type Field = { name: string; label: string; type: CustomFieldType; value: Prisma.InputJsonValue; repeaterFields?: Prisma.InputJsonValue };
const text = (name: string, label: string, value: string): Field => ({ name, label, type: 'text', value });
const copy = (name: string, label: string, value: string): Field => ({ name, label, type: 'textarea', value });
const image = (name: string, label: string, value: string): Field => ({ name, label, type: 'image', value });
export const rows = (name: string, label: string, columns: [string, string, CustomFieldType][], values: Record<string, string>[]): Field => ({
  name, label, type: 'repeater', value: values,
  repeaterFields: columns.map(([key, title, type]) => ({ name: key, label: title, type, required: false })),
});
const titleCol: [string, string, CustomFieldType] = ['title', 'Title', 'textarea'];
const copyCol: [string, string, CustomFieldType] = ['text', 'Description', 'textarea'];
const imageCol: [string, string, CustomFieldType] = ['image', 'Image', 'image'];
const linkCol: [string, string, CustomFieldType] = ['href', 'Link path or URL', 'text'];
const iconCol: [string, string, CustomFieldType] = ['icon', 'Template icon class', 'text'];
const roleCol: [string, string, CustomFieldType] = ['role', 'Caption', 'text'];
const item = (title: string, text: string, icon: string) => ({ title, text, icon });
const sectionHeading = (name: string, tagline: string, heading: string) => [
  text(name + '_tagline', 'Section label', tagline),
  copy(name + '_heading', 'Section heading', heading),
];
const aboutGroup = {
  name: 'About layout',
  fields: [
    ...sectionHeading('care_about', 'Know about us', ''),
    text('care_about_badge_title', 'Photo badge heading', 'Local'),
    text('care_about_badge_copy', 'Photo badge label', 'Care support'),
    text('care_about_badge_note', 'Photo note', 'Family-focused care'),
    text('care_about_box_1', 'First highlight heading', 'Care at home'),
    text('care_about_box_1_text', 'First highlight description', 'Discuss visits and support with daily routines.'),
    text('care_about_box_2', 'Second highlight heading', 'Stay connected'),
    text('care_about_box_2_text', 'Second highlight description', 'Agree how and when family updates are shared.'),
    text('care_about_point_1', 'First checklist item', 'Support in Kolkata, Sonarpur and nearby areas'),
    text('care_about_point_2', 'Second checklist item', 'Help coordinating appointments and hospital visits'),
    text('care_about_button', 'Button label', 'Learn More'),
  ],
};
const homeGroups = [
  { name: 'Header and footer', fields: [
    text('care_header_button', 'Header button label', 'Get a Consultation'),
    text('care_header_link', 'Header button link', '/contact-us'),
    text('care_topbar_note', 'Top bar note', 'Elder care and family support'),
    text('care_footer_links', 'Footer navigation heading', 'Links'),
    text('care_footer_articles', 'Footer articles heading', 'Latest Guides'),
    text('care_footer_find', 'Footer search heading', 'Find Care'),
    copy('care_footer_find_copy', 'Footer search description', 'Explore services and guides for older adults and their families.'),
  ] },
  { name: 'Hero carousel', fields: [
    rows('care_slides', 'Slides', [titleCol, ['tagline', 'Label', 'text'], imageCol, linkCol, ['button', 'Button label', 'text']], [
      { title: '', tagline: 'Elder care services', image: '', href: '/contact-us', button: 'Get a Consultation' },
      { title: 'Support For Parents\nWhen You\nLive Away', tagline: 'NRI parents care', image: images + 'backgrounds/slider-1-2.jpg', href: '/services/nri-parents-care', button: 'Explore NRI Parents Care' },
      { title: 'Practical Help\nWith Hospital\nVisits', tagline: 'Hospital assistance', image: images + 'backgrounds/slider-1-3.jpg', href: '/services/hospital-assistance', button: 'Explore Hospital Assistance' },
    ]),
  ] },
  { name: 'Feature cards', fields: [
    rows('care_features', 'Feature cards', [titleCol, copyCol, iconCol], [
      item('Guidance You\nCan Trust', 'Discuss the help that fits your family’s needs and preferences.', 'icon-guidance'),
      item('Support For\nFamilies Living Apart', 'Ask about regular visits and keeping family members informed.', 'icon-care'),
      item('Practical Help\nWhen You Need It', 'Ask about appointments, hospital visits and care coordination.', 'icon-support'),
    ]),
  ] },
  aboutGroup,
  { name: 'Featured services', fields: [
    ...sectionHeading('care_services', 'Our services', 'The Services We Offer\nTo Our Clients'),
    text('care_service_eyebrow', 'Card ribbon', 'Service'),
    text('care_service_button', 'Card link label', 'Learn More'),
  ] },
  { name: 'Why choose us', fields: [
    ...sectionHeading('care_why', 'Why choose us', 'Support For The Whole Family'),
    copy('care_why_text', 'Introduction', 'A local point of contact for families arranging elder care, from everyday visits to practical help with appointments.'),
    image('care_why_image', 'Photo', images + 'resources/why-choose-1-1.jpg'),
    { name: 'care_why_count', label: 'Counter value', type: 'number' as const, value: 4 },
    text('care_why_suffix', 'Counter suffix', ''),
    text('care_why_count_label', 'Counter label', 'Core Care Areas'),
    rows('care_why_cards', 'Reasons to choose us', [titleCol, copyCol, iconCol], [
      item('Companionship', 'Discuss regular check-ins and support with daily routines.', 'icon-emotion'),
      item('Clear options', 'Ask about the visits, inclusions and costs that apply to your plan.', 'icon-value'),
      item('Local support', 'Arrange practical help with hospital visits and appointments.', 'icon-old-man'),
      item('Family updates', 'Agree what information can be shared and who receives it.', 'icon-controls'),
    ]),
  ] },
  { name: 'Care options carousel', fields: [
    ...sectionHeading('care_portfolio', 'Explore care options', 'Find Support That Fits\nYour Family'),
    rows('care_portfolio_cards', 'Care options', [titleCol, ['category', 'Category', 'text'], imageCol, linkCol], [
      ['NRI Parents Care', 'Family support', 'nri-parents-care'],
      ['Family Membership', 'Recurring care', 'family-membership'],
      ['Hospital Assistance', 'Practical coordination', 'hospital-assistance'],
      ['Verified Caregiver Support', 'Support at home', 'verified-caregiver-support'],
      ['Annual Care Plan', 'Longer-term care', 'annual-care-plan'],
    ].map(([title, category, slug], i) => ({ title, category, href: '/services/' + slug, image: images + 'portfolio/portfolio-1-' + (i + 1) + '.jpg' }))),
  ] },
  { name: 'How care works', fields: [
    ...sectionHeading('care_process', 'How it works', 'We’re Here Every Step\nOf The Way'),
    rows('care_steps', 'Steps', [titleCol, copyCol, iconCol], [
      item('Tell Us What\nYou Need', 'Share your locality and the kind of support your family is looking for.', 'icon-phone'),
      item('Discuss Your\nOptions', 'Ask about availability, visits, costs and family updates.', 'icon-care'),
      item('Agree On The\nNext Steps', 'Decide what fits your family and how to stay in touch.', 'icon-elderly'),
    ]),
  ] },
  { name: 'Family feedback carousel', fields: [
    ...sectionHeading('care_reviews', 'Testimonials', 'What Families Say About Our Care'),
    ...sectionHeading('care_questions', 'Questions from families', 'Helpful Answers Before You Arrange Care'),
  ] },
  { name: 'Care roles carousel', fields: [
    ...sectionHeading('care_team', 'Who can help', 'People And Support Around Your Care'),
    rows('care_team_cards', 'Care roles', [titleCol, roleCol, imageCol, linkCol], [
      { title: 'Caregivers', role: 'Daily routines and check-ins', image: images + 'team/team-1-1.jpg', href: '/services/verified-caregiver-support' },
      { title: 'Care Coordinators', role: 'Visits and family updates', image: images + 'team/team-1-2.jpg', href: '/services/nri-parents-care' },
      { title: 'Hospital Companions', role: 'Practical hospital support', image: images + 'team/team-1-3.jpg', href: '/services/hospital-assistance' },
    ]),
  ] },
  { name: 'Guides carousel', fields: [...sectionHeading('care_articles', 'Latest guides', 'Read Our Latest\nCare Guides')] },
];

const newPages = [
  { slug: 'articles', title: 'Care Guides', heading: 'Practical guides for families', description: '<p>Explore ways to plan visits, share updates and prepare for appointments.</p>' },
  { slug: 'search', title: 'Search', heading: 'Find care and information', description: '', privatePage: true },
  { slug: 'page-not-found', title: 'Page Not Found', heading: '404', description: '<p>Visit the homepage or explore our care services.</p>', privatePage: true },
  { slug: 'thank-you', title: 'Thank You', heading: 'Your enquiry has been received.', description: '<p>The Promise4u team will follow up using the contact details you provided.</p>', privatePage: true },
  { slug: 'planning-care-for-a-parent', title: 'Planning care for a parent from afar', heading: 'Planning care for a parent from afar', shortDescription: 'Family care', featureImage: images + 'blog/blog-1-1.jpg', description: '<p>Start by asking what kind of help your parent would like and which routines matter most to them. Agree which visits, reminders or practical tasks would make a difference.</p><p>Pick a time and channel for regular updates. Ask your parent what information they’re comfortable sharing and who should receive it. If several family members are involved, agree who will be the main point of contact.</p><p>Bring these preferences to your first conversation with a caregiver or care coordinator. Ask how changes to visits or availability will be communicated.</p>' },
  { slug: 'planning-a-hospital-visit', title: 'Preparing for a hospital visit', heading: 'Preparing for a hospital visit', shortDescription: 'Hospital assistance', featureImage: images + 'blog/blog-1-2.jpg', description: '<p>Confirm the appointment time, address and any registration requirements directly with the hospital. Plan transport, allow time for check-in and confirm who will accompany your family member.</p><p>Ask the hospital what documents to bring and who to contact about follow-up. Agree with your family member who should receive updates and when.</p>' },
  { slug: 'choosing-an-elder-care-plan', title: 'Questions to ask when choosing a care plan', heading: 'Questions to ask when choosing a care plan', shortDescription: 'Care planning', featureImage: images + 'blog/blog-1-3.jpg', description: '<p>Write down the support your family needs now and what may change. Ask each provider about coverage, visit schedules, inclusions and how to add or reschedule visits.</p><p>Ask who your main contact will be, how the provider handles feedback and which information can be shared with authorised family members. Confirm the total costs and service limits before committing.</p>' },
];

export async function seedGroup(db: Prisma.TransactionClient, pageId: bigint, group: { name: string; fields: Field[] }, sortOrder: number) {
  const existing = await db.customFieldGroup.findFirst({ where: { pageId, name: group.name, deletedAt: null } });
  const { id: groupId } = existing ?? await db.customFieldGroup.create({ data: { pageId, name: group.name, sortOrder } });
  for (const [index, { value, ...field }] of group.fields.entries()) {
    const { id: customFieldId } = await db.customField.upsert({
      where: { name: field.name },
      create: { ...field, sortOrder: index },
      update: {},
    });
    const key = { pageId, customFieldId };
    await db.customFieldPage.upsert({ where: { customFieldId_pageId: key }, create: { ...key, groupId }, update: {} });
    await db.pageCustomFieldValue.upsert({ where: { pageId_customFieldId: key }, create: { ...key, value }, update: {} });
  }
}

export async function seedCareold(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const marker = 'promise4u_careold_seed_v6';
    if (await db.setting.findUnique({ where: { key: marker } })) return;
    await db.page.updateMany({
      where: { slug: home, heading: 'Helping older adults live well at home' },
      data: { heading: 'Helping Older Adults\nLive Well\nAt Home' },
    });
    const articleSlugs = newPages.filter(page => page.featureImage).map(page => page.slug);
    for (const { slug, privatePage, ...page } of newPages) {
      await db.page.upsert({
        where: { slug },
        create: { slug, ...page, publishedAt: new Date(), status: 'published', robotsIndex: privatePage ? 'noindex' : 'index' },
        update: {},
      });
    }
    const websitePages = await db.page.findMany({
      where: { slug: { in: [home, 'about-us', 'services', 'care-plans', 'faq', 'locations', 'reviews', 'contact-us', ...newPages.map(page => page.slug)] }, deletedAt: null },
      select: { slug: true, id: true },
    });
    for (const page of websitePages) {
      if (page.slug === home) {
        for (const [index, group] of homeGroups.entries()) await seedGroup(db, page.id, group, index);
        const slideField = await db.customField.findUniqueOrThrow({ where: { name: 'care_slides' }, select: { id: true } });
        const slideKey = { pageId_customFieldId: { pageId: page.id, customFieldId: slideField.id } };
        const savedSlides = await db.pageCustomFieldValue.findUnique({ where: slideKey });
        if (Array.isArray(savedSlides?.value)) {
          const oldTitles: Record<string, string> = {
            'Support For Parents\nWhen You Live Away': 'Support For Parents\nWhen You\nLive Away',
            'Practical Help\nWith Hospital Visits': 'Practical Help\nWith Hospital\nVisits',
          };
          let changed = false;
          const values = savedSlides.value.map(slide => {
            if (!slide || typeof slide !== 'object' || Array.isArray(slide) || typeof slide.title !== 'string') return slide;
            const title = oldTitles[slide.title];
            if (!Object.prototype.hasOwnProperty.call(oldTitles, slide.title)) return slide;
            changed = true;
            return { ...slide, title };
          });
          if (changed) await db.pageCustomFieldValue.update({ where: slideKey, data: { value: values as Prisma.InputJsonValue } });
        }
      } else {
        const head = { name: 'Page banner', fields: [image('care_page_banner', 'Banner image', '')] };
        await seedGroup(db, page.id, head, 0);
        if (page.slug === 'about-us') {
          await seedGroup(db, page.id, aboutGroup, 1);
          await seedGroup(db, page.id, { name: 'About photo and call to action', fields: [
            image('care_about_intro_image', 'About photo', images + 'resources/about-2-1.jpg'),
            { name: 'care_about_intro_count', label: 'Photo counter value', type: 'number', value: 8 },
            text('care_about_intro_count_label', 'Photo counter label', 'Care Services'),
            copy('care_about_feature_statement', 'Feature section statement', 'Helping families plan care and stay connected, wherever they are.'),
            text('care_about_team_button', 'Care roles button', 'Explore Services'),
            text('care_about_cta_title', 'Contact banner heading', 'Talk To Us About Care'),
            copy('care_about_cta_copy', 'Contact banner description', 'Tell us what support your family needs. We’ll help you understand the options in your area.'),
            text('care_about_cta_button', 'Contact banner button', 'Contact Our Team'),
          ] }, 2);
          const sharedGroups = homeGroups.filter(group => ['Feature cards', 'Why choose us', 'Family feedback carousel'].includes(group.name));
          for (const [index, group] of sharedGroups.entries()) await seedGroup(db, page.id, group, 3 + index);
          const roleHeadings = homeGroups.find(group => group.name === 'Care roles carousel')!.fields.filter(field => field.type !== 'repeater');
          await seedGroup(db, page.id, { name: 'Care roles carousel', fields: [
            ...roleHeadings,
            rows('care_about_roles', 'Care roles', [titleCol, roleCol, imageCol, linkCol], [
              { title: 'Caregivers', role: 'Daily routines and check-ins', image: images + 'team/team-2-1.jpg', href: '/services/verified-caregiver-support' },
              { title: 'Care Coordinators', role: 'Visits and family updates', image: images + 'team/team-2-2.jpg', href: '/services/nri-parents-care' },
              { title: 'Hospital Companions', role: 'Practical hospital support', image: images + 'team/team-2-3.jpg', href: '/services/hospital-assistance' },
              { title: 'Emergency Coordinators', role: 'Practical help arranging support', image: images + 'team/team-2-4.jpg', href: '/services/emergency-coordination' },
            ]),
          ] }, 6);
        }
        if (page.slug === 'articles') {
          const fields = [rows('care_guide_links', 'Published guides', [['slug', 'CMS page slug', 'text']], articleSlugs.map(slug => ({ slug })))];
          await seedGroup(db, page.id, { name: 'Care guide listing', fields }, 1);
        }
        if (page.slug === 'contact-us') {
          const fields = [
            text('care_contact_form_heading', 'Form heading', 'Send Us A Message'),
            copy('care_contact_form_copy', 'Form introduction', 'Share your locality and the kind of care you’re looking for.'),
            text('care_contact_form_button', 'Submit button label', 'Send Enquiry'),
          ];
          await seedGroup(db, page.id, { name: 'Contact form', fields }, 1);
          await seedGroup(db, page.id, { name: 'Contact map and layout', fields: [
            text('care_contact_map_url', 'Map embed URL', 'https://www.google.com/maps?q=Sonarpur%2C%20West%20Bengal%2C%20India&z=12&output=embed'),
            text('care_contact_map_title', 'Map title', 'Promise4u service area near Sonarpur'),
            text('care_contact_area_label', 'Care areas heading', 'Care Areas'),
            text('care_contact_support_label', 'Support heading', 'Support'),
            image('care_contact_illustration', 'Contact section illustration', images + 'shapes/contact-2-1.png'),
          ] }, 2);
        }
      }
    }
    const guides = websitePages.find(page => page.slug === 'articles');
    if (guides && !await db.frontendMenu.findFirst({ where: { pageId: guides.id } })) {
      const { _max } = await db.frontendMenu.aggregate({ where: { parentId: null }, _max: { sortOrder: true } });
      await db.frontendMenu.create({ data: { title: 'Care Guides', pageId: guides.id, type: 'page', sortOrder: (_max.sortOrder ?? 0) + 1 } });
    }
    const servicesPage = websitePages.find(page => page.slug === 'services');
    const servicesMenu = servicesPage && await db.frontendMenu.findFirst({
      where: { pageId: servicesPage.id, parentId: null, status: 'active' },
      select: { id: true },
    });
    if (servicesMenu && !await db.frontendMenu.count({ where: { parentId: servicesMenu.id } })) {
      const services = await db.service.findMany({
        where: { status: 'active', deletedAt: null },
        orderBy: { id: 'asc' },
        select: { title: true, slug: true },
        take: 8,
      });
      for (const [sortOrder, service] of services.entries()) {
        await db.frontendMenu.create({ data: {
          title: service.title, parentId: servicesMenu.id, type: 'custom_url',
          url: '/services/' + service.slug, sortOrder,
        } });
      }
    }
    await db.setting.create({ data: { key: marker, value: true } });
  }, { timeout: 30000 });
}

export async function seedCarePlanFields(prisma: PrismaService) {
  const supportHeading = 'Need Help Choosing a Care Plan?';
  await prisma.$transaction(async db => {
    const page = await db.page.findFirst({ where: { slug: 'care-plans', deletedAt: null }, select: { id: true } });
    if (!page) return;
    await seedGroup(db, page.id, { name: 'Care plan listing', fields: [
      text('care_plans_button', 'Plan button label', 'Explore Plan'),
    ] }, 1);
    await seedGroup(db, page.id, { name: 'Care plan support banner', fields: [
      copy('care_plans_support_heading', 'Support heading', supportHeading),
      copy('care_plans_support_copy', 'Support description', 'Ask our team about visits, what each plan includes, and the options available in your area.'),
      text('care_plans_support_link', 'Support link', '/contact-us'),
      image('care_plans_support_image_1', 'First support photo', images + 'resources/cta-2-1.jpg'),
      image('care_plans_support_image_2', 'Second support photo', images + 'resources/cta-2-2.jpg'),
      image('care_plans_support_image_3', 'Third support photo', images + 'resources/cta-2-3.jpg'),
    ] }, 2);
    await db.pageCustomFieldValue.updateMany({
      where: { pageId: page.id, customField: { name: 'care_plans_support_heading' }, value: { equals: 'Need Help Choosing\na Care Plan?' } },
      data: { value: supportHeading },
    });
  });
}
