import type { Prisma } from '@prisma/client';
import type { PrismaService } from './prisma.service';
import { withServicePageDetails } from '../src/service/service-details-content';

const nriPhoto = 'service-catalogue/nri-parents-care.webp';

const services = [
  {
    slug: 'elder-care-wellness',
    title: 'Elder Care & Wellness Management',
    image: 'service-catalogue/elder-care-wellness.webp',
    summary: 'Plan regular check-ins and everyday support around your loved one’s routines and preferences.',
    description: 'A Care Manager can help your family agree on a visit schedule, plan wellness calls and decide which updates to share. Start with the support your loved one wants and review the arrangements together when those needs change.',
    checklist: ['Dedicated Care Manager', 'Scheduled visits at home', 'Regular wellness calls', 'Personalised care planning', 'Medicine reminders', 'Help coordinating wellness checks', 'Agreed updates for family members'],
    enquiry: 'Tell us which routines matter most, which visits or calls would be helpful, and who should receive updates.',
  },
  {
    slug: 'nri-parents-care',
    title: 'NRI & Outstation Parents Care',
    image: nriPhoto,
    summary: 'Arrange local support for your parents and stay in touch when you live abroad or in another city.',
    description: 'Agree on a local care contact, a visit schedule and how your family will receive updates. Your Care Manager can help coordinate everyday needs and appointments, and discuss what to do if urgent support is needed.',
    checklist: ['Local Care Manager', 'Scheduled home visits', 'Regular family communication', 'Help arranging healthcare appointments', 'Emergency coordination, subject to availability', 'Monthly care reports by arrangement', 'Coordination of daily living support'],
    enquiry: 'Share your parents’ locality, your preferred way to receive updates and the time zone that works for your family.',
  },
  {
    slug: 'emergency-coordination',
    title: 'Emergency Assistance',
    image: 'service-catalogue/emergency-coordination.webp',
    summary: 'Discuss how urgent support, hospital arrangements and family notifications can be coordinated.',
    description: 'Plan ahead by agreeing on family contacts and asking what assistance is available in your area. Depending on coverage, our team can help contact local providers, coordinate arrangements with the hospital and keep family members informed.',
    checklist: ['Confirm emergency contact channels and coverage hours', 'Ambulance coordination where available', 'Liaison with local response partners', 'Hospital admission coordination', 'Family notification', 'Follow-up after the incident'],
    enquiry: 'Ask which support is available in your locality and how family members will be notified. In an immediate emergency, call local emergency services.',
  },
  {
    slug: 'home-healthcare-nursing',
    title: 'Home Healthcare & Nursing',
    image: 'care-audiences/recovery.webp',
    summary: 'Explore healthcare and practical support at home through qualified care partners.',
    description: 'Tell us about the home support your family is looking for. We can help you explore available partners for nursing, rehabilitation, home visits and equipment. The relevant provider can advise on clinical care and confirm availability.',
    checklist: ['Home nursing enquiries', 'Caregivers and attendants', 'Doctor home visits by arrangement', 'Physiotherapy at home', 'Post-operative support', 'Care options for seniors who need to remain in bed', 'Medical equipment coordination'],
    enquiry: 'Share the type of help you need, the locality and your preferred schedule. Keep medical records out of the enquiry form.',
  },
  {
    slug: 'hospital-assistance',
    title: 'Hospital & Medical Companion',
    image: 'hero-3.webp',
    summary: 'Arrange practical accompaniment and coordination before, during and after a hospital visit.',
    description: 'A companion can help your loved one navigate appointments and the practical steps around a hospital visit. Tell us whether you need help with booking, transport, paperwork or arrangements for returning home.',
    checklist: ['Help booking appointments', 'Hospital visit accompaniment', 'Support with admission arrangements', 'Diagnostic centre accompaniment', 'Help organising medical documents', 'Discharge coordination', 'Medical transport arrangements'],
    enquiry: 'Include the hospital or centre, appointment date and any mobility or transport support needed.',
  },
  {
    slug: 'preventive-healthcare-diagnostics',
    title: 'Preventive Healthcare & Diagnostics',
    image: 'service-catalogue/preventive-healthcare-diagnostics.webp',
    summary: 'Coordinate preventive check-ups, diagnostic appointments and consultations through healthcare providers.',
    description: 'We can help arrange provider-led check-ups, home sample collection where available and specialist or video consultations. Discuss recommended tests and results with the treating healthcare professional.',
    checklist: ['Preventive check-up coordination', 'Home sample collection where available', 'Provider-led blood pressure and blood sugar screening', 'Diagnostic test appointments', 'Doctor video consultations', 'Specialist appointments', 'Help organising reports'],
    enquiry: 'Share the type of appointment or test you want help arranging and any timing or travel preferences.',
  },
  {
    slug: 'daily-living-assistance',
    title: 'Daily Living & Lifestyle Assistance',
    image: 'service-catalogue/daily-living-assistance.webp',
    summary: 'Get practical help with errands, household arrangements and everyday tasks.',
    description: 'Choose the tasks your loved one wants support with, from buying essentials to dealing with bills or using a phone. Agree what the helper will do, when they will visit and how to handle sensitive tasks such as banking.',
    checklist: ['Shopping for groceries and essentials', 'Help collecting prescribed medicines', 'Accompaniment to the bank', 'Help with utility bills', 'Home maintenance coordination', 'Help with phones and digital services', 'Personal errands and local transport arrangements'],
    enquiry: 'List the errands or routines you want help with, and say whether the support is occasional or recurring.',
  },
  {
    slug: 'companionship-wellbeing',
    title: 'Companionship & Emotional Well-being',
    image: 'service-catalogue/companionship-wellbeing.webp',
    summary: 'Make time for conversation, familiar hobbies and social connection.',
    description: 'Plan companionship around what your loved one enjoys, whether that is a chat over tea, reading together or joining a local activity. If your family is looking for counselling, ask about a referral to a qualified professional.',
    checklist: ['Companionship visits', 'Regular conversations', 'Recreational activities', 'Reading and shared hobbies', 'Opportunities for social interaction', 'Everyday emotional support', 'Referral to qualified counselling when requested'],
    enquiry: 'Tell us which interests, languages and times would make visits comfortable for your loved one.',
  },
  {
    slug: 'senior-happiness-club',
    title: 'Promise4u Senior Happiness Club',
    image: 'service-catalogue/senior-happiness-club.webp',
    summary: 'Connect with other older adults through gatherings, celebrations and shared activities.',
    description: 'The club gives older adults a chance to spend time together and explore activities they enjoy. Ask about the upcoming calendar, venues and ways to take part.',
    checklist: ['Monthly social gatherings when scheduled', 'Birthday celebrations', 'Festive get-togethers', 'Yoga and wellness activities', 'Cultural programmes', 'Indoor games and recreation', 'Group outings'],
    enquiry: 'Share the activities you’re interested in and tell us about any access or transport needs.',
  },
  {
    slug: 'senior-travel-outings',
    title: 'Senior Citizen Travel & Outings',
    image: 'service-catalogue/senior-travel-outings.webp',
    summary: 'Explore group trips and local outings planned around older adults’ comfort and mobility.',
    description: 'Discuss destinations, the pace of the itinerary and practical needs such as rest breaks, accessible transport and accommodation. Ask what arrangements are available for the trip you’re considering.',
    checklist: ['Group tours for older adults', 'Pilgrimage trips', 'Local day outings', 'Travel companions where available', 'Transport and accommodation coordination', 'Help arranging accessibility support'],
    enquiry: 'Share your preferred dates or destinations and any accessibility needs that would affect the itinerary.',
  },
  {
    slug: 'home-safety-assisted-living',
    title: 'Home Safety & Assisted Living Support',
    image: 'service-catalogue/home-safety-assisted-living.webp',
    summary: 'Explore practical changes that make moving around at home easier for your loved one.',
    description: 'Discuss the parts of the home your loved one finds difficult to use. We can help coordinate an assessment and connect your family with relevant providers for accessibility changes or mobility equipment.',
    checklist: ['Home safety assessment coordination', 'Help identifying fall hazards', 'Bathroom accessibility arrangements', 'Grab bar installation coordination', 'Wheelchair and walker arrangements', 'Emergency contact planning', 'Coordination of accessibility improvements'],
    enquiry: 'Tell us which rooms or daily activities are difficult and whether mobility equipment is already being used.',
  },
];

async function refreshNriServicePhoto(db: Prisma.TransactionClient) {
  const marker = 'promise4u_nri_service_photo_v1';
  if (await db.setting.findUnique({ where: { key: marker } })) return;
  const oldImage = '/promise4u/images/care-audiences/families-abroad.webp';
  const image = '/promise4u/images/' + nriPhoto;
  const where = { slug: 'nri-parents-care', deletedAt: null };
  await db.service.updateMany({
    where: { ...where, featureImage: oldImage },
    data: { featureImage: image },
  });
  await db.service.updateMany({
    where: { ...where, serviceBanner: oldImage },
    data: { serviceBanner: image },
  });

  const portfolio = await db.pageCustomFieldValue.findFirst({
    where: { page: { slug: 'home' }, customField: { name: 'care_portfolio_cards' } },
    select: { id: true, value: true },
  });
  if (portfolio && Array.isArray(portfolio.value)) {
    const updated = portfolio.value.map(row => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
      return row.href === '/services/nri-parents-care' && row.image === oldImage ? { ...row, image } : row;
    });
    await db.pageCustomFieldValue.update({
      where: { id: portfolio.id },
      data: { value: updated as Prisma.InputJsonArray },
    });
  }
  await db.setting.create({ data: { key: marker, value: true } });
}

export async function seedServiceReference(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    await refreshNriServicePhoto(db);
    const marker = 'promise4u_service_reference_v1';
    if (await db.setting.findUnique({ where: { key: marker } })) return;

    const cards = new Map<string, { title: string; image: string }>();
    for (const { slug, title, image, summary, description, checklist, enquiry } of services) {
      const service = await db.service.findUniqueOrThrow({ where: { slug } });
      if (service.deletedAt) continue;

      const featureImage = '/promise4u/images/' + image;
      await db.service.update({
        where: { id: service.id },
        data: {
          title, heading: title, shortDescription: summary, description: '<p>' + description + '</p>',
          featureImage, serviceBanner: featureImage,
          details: withServicePageDetails(service.details, {
            supportTitle: 'What you can arrange',
            supportChecklist: checklist.join('\n'),
            faqHeading: 'Common Questions',
            ctaTitle: 'Talk to us about care',
            ctaText: enquiry,
            ctaButton: 'Send a Care Enquiry',
          }),
        },
      });
      const url = '/services/' + slug;
      await db.frontendMenu.updateMany({ where: { url }, data: { title } });
      cards.set(url, { title, image: featureImage });
    }

    const portfolio = await db.pageCustomFieldValue.findFirst({
      where: { page: { slug: 'home' }, customField: { name: 'care_portfolio_cards' } },
      select: { id: true, value: true },
    });
    if (portfolio && Array.isArray(portfolio.value)) {
      const updated = portfolio.value.map(row => {
        if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row.href !== 'string') return row;
        const card = cards.get(row.href);
        return card ? { ...row, ...card } : row;
      });
      await db.pageCustomFieldValue.update({
        where: { id: portfolio.id },
        data: { value: updated as Prisma.InputJsonArray },
      });
    }
    await db.setting.create({ data: { key: marker, value: true } });
  }, { timeout: 30000 });
}
