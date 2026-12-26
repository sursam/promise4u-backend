import { NotFoundException } from '@nestjs/common';
import { ServiceStatus } from '@prisma/client';
import { ContactCommunicationService } from './contact-communication.service';

jest.mock('sanitize-html', () => ({ __esModule: true, default: (value: string) => value }));

describe('ContactCommunicationService service enquiries', () => {
  const prisma = {
    service: { findFirst: jest.fn() },
    serviceEnquiry: { create: jest.fn(), findMany: jest.fn(), count: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
    contactSubmission: { create: jest.fn() },
    setting: { findUnique: jest.fn() },
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };
  const mail = { sendServiceEnquiry: jest.fn(), sendContactSubmission: jest.fn() };
  const service = new ContactCommunicationService(prisma as any, mail as any);
  const dto = {
    name: 'Jane Customer',
    email: 'JANE@example.com',
    phone: '+91 90000 00000',
    serviceSlug: 'nri-parents-care',
    message: 'Please contact me about an care visits.',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.setting.findUnique.mockResolvedValue({ value: { footer: { email: 'admin@example.com' } } });
  });

  it('resolves the active service, stores the enquiry, and sends both email templates', async () => {
    prisma.service.findFirst.mockResolvedValue({ id: BigInt(42), title: 'Care &amp; Family Support', slug: dto.serviceSlug });
    prisma.serviceEnquiry.create.mockResolvedValue({ uuid: 'submission-uuid', createdAt: new Date() });
    mail.sendServiceEnquiry.mockResolvedValue(undefined);

    await expect(service.createServiceEnquiry(dto)).resolves.toMatchObject({ status: 201 });
    expect(prisma.service.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { slug: dto.serviceSlug, status: ServiceStatus.active, deletedAt: null },
    }));
    expect(prisma.serviceEnquiry.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        email: 'jane@example.com',
        serviceId: BigInt(42),
        serviceTitle: 'Care & Family Support',
        serviceSlug: dto.serviceSlug,
      }),
    }));
    expect(mail.sendServiceEnquiry).toHaveBeenCalledWith(expect.objectContaining({
      serviceTitle: 'Care & Family Support',
      serviceSlug: dto.serviceSlug,
    }), 'admin@example.com');
  });

  it('rejects a service slug that is not active and available', async () => {
    prisma.service.findFirst.mockResolvedValue(null);
    await expect(service.createServiceEnquiry(dto)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.serviceEnquiry.create).not.toHaveBeenCalled();
    expect(mail.sendServiceEnquiry).not.toHaveBeenCalled();
  });

  it('lists service enquiries from the dedicated table for admin management', async () => {
    const enquiry = { id: BigInt(7), serviceTitle: 'NRI Parents Care', status: 'new' };
    prisma.serviceEnquiry.findMany.mockResolvedValue([enquiry]);
    prisma.serviceEnquiry.count.mockResolvedValue(1);

    await expect(service.listServiceEnquiries({ page: 1, limit: 10 })).resolves.toMatchObject({
      enquiries: [enquiry],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });
    expect(prisma.serviceEnquiry.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    }));
  });

  it('stores a contact submission and sends admin and customer email templates', async () => {
    const contact = { name: 'John Customer', email: 'JOHN@example.com', phone: '+91 91111 11111', subject: 'General care question', message: 'Please contact me about an care visits.' };
    prisma.contactSubmission.create.mockResolvedValue({ uuid: 'contact-uuid', createdAt: new Date() });
    mail.sendContactSubmission.mockResolvedValue(undefined);

    await expect(service.create(contact)).resolves.toMatchObject({ status: 201 });
    expect(prisma.contactSubmission.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ email: 'john@example.com' }) }));
    expect(mail.sendContactSubmission).toHaveBeenCalledWith(expect.objectContaining({
      name: contact.name,
      email: 'john@example.com',
      subject: contact.subject,
    }), 'admin@example.com');
  });
});
