import nodemailer from 'nodemailer';
import { ServiceEnquiryMailService } from './service-enquiry-mail.service';

jest.mock('nodemailer', () => ({
  __esModule: true,
  default: { createTransport: jest.fn() },
}));

describe('ServiceEnquiryMailService', () => {
  const sendMail = jest.fn().mockResolvedValue({ messageId: 'test-message' });
  const values: Record<string, string> = {
    MAIL_ENABLED: 'true',
    APP_NAME: 'Promise4u',
    MAIL_ADMIN_ADDRESS: 'devtest@eclicksoftwares.in',
    MAIL_HOST: 'smtp.example.com',
    MAIL_PORT: '587',
    MAIL_USERNAME: 'smtp-user@example.com',
    MAIL_PASSWORD: 'test-password',
    MAIL_ENCRYPTION: 'tls',
    MAIL_FROM_ADDRESS: 'no-reply@example.com',
    MAIL_FROM_NAME: 'Promise4u',
  };
  const config = { get: jest.fn((key: string) => values[key]) };

  beforeEach(() => {
    jest.clearAllMocks();
    (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail });
  });

  it('sends the admin copy to MAIL_ADMIN_ADDRESS with a decoded service title', async () => {
    const mail = new ServiceEnquiryMailService(config as any);

    await mail.sendServiceEnquiry({
      name: 'Jane Customer',
      email: 'jane@example.com',
      phone: '+61 400 000 000',
      serviceTitle: 'Port & Vessel Discharge',
      serviceSlug: 'port-vessel-discharge',
      message: 'Please contact me about an upcoming movement.',
    }, 'cms-admin@example.com');

    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(sendMail).toHaveBeenNthCalledWith(1, expect.objectContaining({
      to: 'devtest@eclicksoftwares.in',
      subject: 'New service enquiry: Port & Vessel Discharge',
      text: expect.stringContaining('Service: Port & Vessel Discharge'),
      html: expect.stringContaining('Port &amp; Vessel Discharge'),
    }));
    const adminMail = sendMail.mock.calls[0][0];
    expect(adminMail.text).not.toContain('Service slug');
    expect(adminMail.text).not.toContain('port-vessel-discharge');
    expect(adminMail.html).not.toContain('Service slug');
    expect(adminMail.html).not.toContain('port-vessel-discharge');
  });
});
