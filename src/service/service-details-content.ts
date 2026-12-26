import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

const fields = {
  sectionHeading: 255,
  highlightOneTitle: 120,
  highlightOneText: 500,
  highlightTwoTitle: 120,
  highlightTwoText: 500,
  supportTitle: 255,
  supportIntro: 1000,
  supportChecklist: 1500,
  supportNote: 1000,
  supportImage: 500,
  faqHeading: 255,
  ctaTitle: 255,
  ctaText: 1000,
  ctaButton: 100,
} as const;

type DetailField = keyof typeof fields;
export type ServicePageDetails = Partial<Record<DetailField, string>>;

export function withServicePageDetails(current: Prisma.JsonValue | undefined, details: ServicePageDetails): Prisma.InputJsonObject {
  return { ...(current && typeof current === 'object' && !Array.isArray(current) ? current : {}), careold: details };
}

export function parseServicePageDetails(json: string): ServicePageDetails {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new BadRequestException('Service detail sections must be valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new BadRequestException('Service detail sections must contain an object.');
  }

  const details: ServicePageDetails = {};
  for (const [field, value] of Object.entries(parsed)) {
    if (!Object.hasOwn(fields, field) || typeof value !== 'string' || value.length > fields[field as DetailField]) {
      throw new BadRequestException('One or more service detail fields are invalid or too long.');
    }
    details[field as DetailField] = value.trim();
  }

  const image = details.supportImage;
  if (image && !/^\/(?![\/\\])[^\u0000-\u001f\\]*$/.test(image) && !/^https?:\/\/[^\s]+$/i.test(image)) {
    throw new BadRequestException('Use a site path or an HTTP(S) URL for the supporting image.');
  }
  return details;
}
