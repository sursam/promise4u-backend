import type { PrismaService } from './prisma.service';
import { withServicePageDetails, type ServicePageDetails } from '../src/service/service-details-content';

const sections: Record<string, {
  heading: string;
  highlights: [[string, string], [string, string]];
  checklist: string[];
  questions: [string, string][];
}> = {
  'nri-parents-care': {
    heading: 'Stay involved from wherever you live',
    highlights: [
      ['Caregiver visits', 'Discuss a visit schedule that works with your parent’s routines and preferences.'],
      ['Family updates', 'Agree what information to share, who receives it and how often.'],
    ],
    checklist: ['Visit frequency', 'Everyday routines', 'Appointment coordination', 'Family update preferences'],
    questions: [
      ['Can we arrange care from another city or country?', 'Yes. You can enquire from wherever you live. Share your parent’s locality and the kind of help they would like so we can discuss availability.'],
      ['Who can receive family updates?', 'Discuss the recipients and update schedule with your parent. Information is shared according to their consent and the care arrangement.'],
    ],
  },
  'family-membership': {
    heading: 'Plan recurring visits around your family',
    highlights: [
      ['Monthly support', 'Ask which recurring visits and coordination options are available for your area.'],
      ['Clear arrangements', 'Discuss the services included, scheduling changes and any additional support you may need.'],
    ],
    checklist: ['Included visits', 'Coordination options', 'Family check-ins', 'Pricing and service limits'],
    questions: [
      ['What is included in a membership?', 'Ask our team for current options, visit frequency, coordination arrangements and service limits for your area.'],
      ['Can we change the visit schedule?', 'Talk to our team about scheduling before choosing an option and ask how changes can be requested.'],
    ],
  },
  'emergency-coordination': {
    heading: 'Agree on a plan before urgent help is needed',
    highlights: [
      ['Family communication', 'Make a list of people who need to be informed and agree who should be contacted first.'],
      ['Hospital arrangements', 'Ask what help may be available with contacting providers or coordinating admission or discharge.'],
    ],
    checklist: ['Family contacts', 'Coverage and hours', 'Transport coordination', 'Hospital arrangements'],
    questions: [
      ['Can this website dispatch emergency help?', 'Call local emergency services for an immediate medical emergency. The Promise4u website and chat are for enquiries.'],
      ['What should we agree in advance?', 'Ask about local coverage, who to contact, and which practical arrangements are available for your family.'],
    ],
  },
  'digital-family-dashboard': {
    heading: 'Agree how authorised family members receive updates',
    highlights: [
      ['Visit records', 'Ask how visit check-ins and routine activity updates could be shared.'],
      ['Privacy preferences', 'Agree what may be shared and confirm who can receive it with the older adult’s consent.'],
    ],
    checklist: ['Visit check-ins', 'Activity summaries', 'Appointment updates', 'Sharing preferences'],
    questions: [
      ['What updates can be shared?', 'Ask about visit records, activity summaries, reminders and appointment updates. The options depend on the care arrangement and consent.'],
      ['How do I confirm access?', 'Talk to our team about availability and which authorised family members would need access.'],
    ],
  },
  'verified-caregiver-support': {
    heading: 'Discuss screening and everyday care at home',
    highlights: [
      ['Caregiver checks', 'Ask which identity, reference and applicable police checks are completed for the caregiver you are considering.'],
      ['Visit arrangements', 'Discuss the older adult’s routines, attendance expectations and how to share feedback.'],
    ],
    checklist: ['Identity and reference checks', 'Visit schedule', 'Care preferences', 'Attendance and feedback'],
    questions: [
      ['Which caregiver checks are available?', 'Ask about identity, address and reference checks, applicable police verification and training for the proposed caregiver.'],
      ['How can we share feedback?', 'Agree on a point of contact and ask how to report concerns or request changes to the arrangement.'],
    ],
  },
  'hospital-assistance': {
    heading: 'Prepare for a hospital visit or discharge',
    highlights: [
      ['Appointment coordination', 'Share the date, location and practical assistance your family would like to arrange.'],
      ['Family communication', 'Agree who should receive updates and how to keep them informed during the visit.'],
    ],
    checklist: ['Appointment details', 'Accompaniment options', 'Transport enquiries', 'Discharge arrangements'],
    questions: [
      ['Can someone accompany my family member?', 'Ask about practical accompaniment for the visit, including the hospital and the date, so our team can confirm availability.'],
      ['Can I ask about discharge arrangements?', 'Yes. Tell us what support you may need and confirm the discharge requirements directly with the hospital.'],
    ],
  },
  'annual-care-plan': {
    heading: 'Make a longer-term plan around changing needs',
    highlights: [
      ['Planned visits', 'Discuss when visits may be helpful during the year and what support they could cover.'],
      ['Review arrangements', 'Ask how to update the plan and what happens if your family needs additional help.'],
    ],
    checklist: ['Scheduled visits', 'Family updates', 'Service limits', 'Review arrangements'],
    questions: [
      ['What is included in an annual plan?', 'Discuss the visits, updates and coordination you would like. Our team can confirm what is available and the applicable limits.'],
      ['Can we revise the plan later?', 'Ask how changes can be requested and whether they affect the schedule, inclusions or cost.'],
    ],
  },
  'medical-companion-card': {
    heading: 'Keep key contact information easy to find',
    highlights: [
      ['Emergency contacts', 'Discuss whose contact details the cardholder would like to include.'],
      ['Consent and updates', 'Agree what information the cardholder is comfortable carrying and who can keep it up to date.'],
    ],
    checklist: ['Preferred contacts', 'Cardholder consent', 'Verified details', 'Update arrangements'],
    questions: [
      ['What details can we discuss for the card?', 'Ask about emergency contacts, family contacts and which verified information can be included with the cardholder’s consent.'],
      ['Should I share medical details in the enquiry form?', 'Please keep medical records out of the website form. Ask our team how to discuss sensitive information privately.'],
    ],
  },
};

export async function seedServiceDetails(prisma: PrismaService) {
  const marker = 'promise4u_service_detail_seed_v1';
  await prisma.$transaction(async db => {
    if (await db.setting.findUnique({ where: { key: marker } })) return;
    const services = await db.service.findMany({
      where: { slug: { in: Object.keys(sections) }, deletedAt: null },
      select: { id: true, slug: true, details: true },
    });
    for (const service of services) {
      const { heading, highlights, checklist, questions } = sections[service.slug];
      if (!(service.details && typeof service.details === 'object' && !Array.isArray(service.details) && service.details.careold)) {
        const details: ServicePageDetails = {
          sectionHeading: heading,
          highlightOneTitle: highlights[0][0], highlightOneText: highlights[0][1],
          highlightTwoTitle: highlights[1][0], highlightTwoText: highlights[1][1],
          supportTitle: 'Advice & Support',
          supportIntro: 'Start by telling us what your family needs. These are useful details to discuss with our team.',
          supportChecklist: checklist.join('\n'),
          supportImage: '/careold/assets/images/resources/service-detail-1.jpg',
          faqHeading: 'Common Questions',
          ctaTitle: 'Let’s Talk About Care',
          ctaText: 'Share your locality and the support you’re looking for so we can discuss availability and next steps.',
          ctaButton: 'Send a Care Enquiry',
        };
        await db.service.update({ where: { id: service.id }, data: { details: withServicePageDetails(service.details, details) } });
      }
      for (const [sortOrder, [question, answer]] of questions.entries()) {
        if (await db.faq.findFirst({ where: { serviceId: service.id, question } })) continue;
        await db.faq.create({ data: { serviceId: service.id, question, answer: '<p>' + answer + '</p>', sortOrder } });
      }
    }
    await db.setting.create({ data: { key: marker, value: true } });
  });
}
