import { BadRequestException } from '@nestjs/common';
import { TestimonialStatus } from '@prisma/client';
import { TestimonialService } from './testimonial.service';

jest.mock('sanitize-html', () => {
  const sanitize = (value: string) =>
    value.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '').trim();
  (sanitize as typeof sanitize & { simpleTransform: () => undefined }).simpleTransform =
    () => undefined;
  return { __esModule: true, default: sanitize };
});

describe('TestimonialService', () => {
  const testimonial = {
    id: 1n,
    uuid: 'testimonial-uuid',
    name: 'John Smith',
    date: null,
    shortDescription: '<p>Excellent service.</p>',
    rating: null,
    status: TestimonialStatus.active,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  const prisma = {
    testimonial: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };
  const service = new TestimonialService(prisma as never);

  beforeEach(() => jest.clearAllMocks());

  it('stores an omitted rating as null and sanitizes rich text', async () => {
    prisma.testimonial.create.mockImplementation(async ({ data }) => ({
      ...testimonial,
      ...data,
    }));

    await service.create({
      name: 'John Smith',
      shortDescription:
        '<p>Excellent <strong>service</strong>.</p><script>alert(1)</script>',
    });

    expect(prisma.testimonial.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        rating: null,
        shortDescription: '<p>Excellent <strong>service</strong>.</p>',
      }),
    });
  });

  it('rejects visually empty rich text', async () => {
    await expect(
      service.create({ name: 'John Smith', shortDescription: '<p><br></p>' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.testimonial.create).not.toHaveBeenCalled();
  });

  it('allows date and rating to be cleared during edit', async () => {
    prisma.testimonial.findFirst.mockResolvedValue({
      ...testimonial,
      date: new Date(),
      rating: 5,
    });
    prisma.testimonial.update.mockResolvedValue(testimonial);

    await service.update('1', { date: null, rating: null });

    expect(prisma.testimonial.update).toHaveBeenCalledWith({
      where: { id: 1n },
      data: { date: null, rating: null },
    });
  });
});
