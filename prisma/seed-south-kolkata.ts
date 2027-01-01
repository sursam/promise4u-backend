import type { Prisma } from '@prisma/client';
import type { PrismaService } from './prisma.service';
import { countryName } from './country-data';

const area = 'South Kolkata';
const replacements = [
  ['Kolkata, Sonarpur and nearby areas, including Garia and Narendrapur', area],
  ['Kolkata, Sonarpur and nearby areas', area],
  ['Kolkata, Sonarpur and nearby communities', area],
  ['Kolkata and the surrounding area', area],
  ['Care areas in and around Kolkata', 'Care in South Kolkata'],
] as const;

function updateAreaCopy(value: string | null) {
  return replacements.reduce((copy, [from, to]) => copy?.replaceAll(from, to) ?? null, value);
}

export async function seedSouthKolkata(prisma: PrismaService) {
  await prisma.$transaction(async db => {
    const marker = 'promise4u_south_kolkata_v1';
    if (await db.setting.findUnique({ where: { key: marker } })) return;

    const country = await db.country.upsert({
      where: { iso2: 'IN' },
      create: { iso2: 'IN', name: countryName('IN') },
      update: {},
    });
    await db.location.upsert({
      where: { slug: 'south-kolkata' },
      create: {
        slug: 'south-kolkata', title: area, countryId: country.id,
        description: '<p>Share your locality or PIN code and the support you need so our team can confirm availability in South Kolkata.</p>',
      },
      update: {},
    });
    await db.location.updateMany({
      where: { slug: { in: ['kolkata', 'sonarpur', 'garia', 'narendrapur'] }, status: 'active', deletedAt: null },
      data: { status: 'inactive' },
    });

    const settings = await db.setting.findUniqueOrThrow({ where: { key: 'site_settings' } });
    const value = settings.value as Prisma.InputJsonObject;
    const footer = value.footer as Prisma.InputJsonObject;
    await db.setting.update({
      where: { id: settings.id },
      data: { value: {
        ...value,
        header: { ...value.header as Prisma.InputJsonObject, address: area },
        footer: {
          ...footer,
          description: typeof footer.description === 'string' ? updateAreaCopy(footer.description) : '',
        },
      } },
    });

    const pages = await db.page.findMany({
      where: { slug: { in: ['home', 'about-us', 'locations', 'partner-with-us'] }, deletedAt: null },
      select: { id: true, heading: true, description: true, shortDescription: true, metaDescription: true },
    });
    for (const { id, ...copy } of pages) {
      await db.page.update({ where: { id }, data: {
        heading: updateAreaCopy(copy.heading) ?? copy.heading,
        description: updateAreaCopy(copy.description) ?? copy.description,
        shortDescription: updateAreaCopy(copy.shortDescription),
        metaDescription: updateAreaCopy(copy.metaDescription),
      } });
    }

    for (const [name, oldValue, value] of [
      ['care_about_point_1', 'Support in Kolkata, Sonarpur and nearby areas', 'Support in South Kolkata'],
      ['care_contact_map_url', 'https://www.google.com/maps?q=Sonarpur%2C%20West%20Bengal%2C%20India&z=12&output=embed', 'https://www.google.com/maps?q=South%20Kolkata%2C%20West%20Bengal%2C%20India&z=12&output=embed'],
      ['care_contact_map_title', 'Promise4u service area near Sonarpur', 'Promise4u care area in South Kolkata'],
    ]) {
      await db.pageCustomFieldValue.updateMany({
        where: { customField: { name }, value: { equals: oldValue } },
        data: { value },
      });
    }

    const faqs = await db.faq.findMany({
      where: { question: 'Where can I enquire about care?', serviceId: null, deletedAt: null },
      select: { id: true, answer: true },
    });
    for (const { id, answer } of faqs) {
      const updated = updateAreaCopy(answer);
      if (updated && updated !== answer) await db.faq.update({ where: { id }, data: { answer: updated } });
    }

    await db.setting.create({ data: { key: marker, value: true } });
  });
}
