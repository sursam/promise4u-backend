import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';

type ServiceEnquiryMail = {
  name: string;
  email: string;
  phone: string;
  serviceTitle: string;
  serviceSlug: string;
  message: string;
};

type ContactSubmissionMail = {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
};

@Injectable()
export class ServiceEnquiryMailService {
  private transporter?: Transporter;

  constructor(private readonly config: ConfigService) {}

  async sendContactSubmission(contact: ContactSubmissionMail, configuredAdminEmail?: string) {
    if (this.config.get<string>('MAIL_ENABLED') !== 'true') return;
    const transporter = this.getTransporter();
    const { adminEmail, appName, from } = this.mailContext(configuredAdminEmail);
    const rows = [
      ['Name', contact.name], ['Email', contact.email],
      ...(contact.phone ? [['Phone', contact.phone]] : []), ['Subject', contact.subject],
    ];

    await Promise.all([
      transporter.sendMail({
        from,
        to: adminEmail,
        replyTo: contact.email,
        subject: `New contact message: ${contact.subject}`,
        text: `New contact message\n\nName: ${contact.name}\nEmail: ${contact.email}\nPhone: ${contact.phone || 'Not provided'}\nSubject: ${contact.subject}\n\nMessage:\n${contact.message}`,
        html: this.template(
          'New contact message',
          'A customer submitted a message through the website contact form.',
          rows,
          contact.message,
          'Reply to this email to contact the customer.',
        ),
      }),
      transporter.sendMail({
        from,
        to: contact.email,
        replyTo: adminEmail,
        subject: `We received your message – ${appName}`,
        text: `Hi ${contact.name},\n\nThank you for contacting ${appName}. We received your message and a member of our team will respond as soon as possible.\n\nSubject: ${contact.subject}\n\nYour message:\n${contact.message}\n\nRegards,\n${appName}`,
        html: this.template(
          `Thanks, ${contact.name}`,
          `Thank you for contacting ${appName}. A member of our team will respond as soon as possible.`,
          [['Subject', contact.subject], ['Email', contact.email], ...(contact.phone ? [['Phone', contact.phone]] : [])],
          contact.message,
          `Regards, ${appName}`,
        ),
      }),
    ]);
  }

  async sendServiceEnquiry(enquiry: ServiceEnquiryMail, configuredAdminEmail?: string) {
    if (this.config.get<string>('MAIL_ENABLED') !== 'true') return;
    const transporter = this.getTransporter();
    const { adminEmail, appName, from } = this.mailContext(configuredAdminEmail);

    await Promise.all([
      transporter.sendMail({
        from,
        to: adminEmail,
        replyTo: enquiry.email,
        subject: `New service enquiry: ${enquiry.serviceTitle}`,
        text: this.adminText(enquiry),
        html: this.adminHtml(enquiry),
      }),
      transporter.sendMail({
        from,
        to: enquiry.email,
        replyTo: adminEmail,
        subject: `We received your ${enquiry.serviceTitle} enquiry`,
        text: this.customerText(enquiry, appName),
        html: this.customerHtml(enquiry, appName),
      }),
    ]);
  }

  private getTransporter() {
    if (this.transporter) return this.transporter;
    const port = Number(this.config.get<string>('MAIL_PORT') || 587);
    this.transporter = nodemailer.createTransport({
      host: this.required('MAIL_HOST'),
      port,
      secure: port === 465,
      requireTLS: String(this.config.get<string>('MAIL_ENCRYPTION') || '').toLowerCase() === 'tls',
      auth: {
        user: this.required('MAIL_USERNAME'),
        pass: this.required('MAIL_PASSWORD'),
      },
    });
    return this.transporter;
  }

  private mailContext(configuredAdminEmail?: string) {
    const appName = this.config.get<string>('APP_NAME') || 'Promise4u Care Services Pvt Ltd';
    const fromNameValue = this.config.get<string>('MAIL_FROM_NAME') || appName;
    return {
      adminEmail: this.config.get<string>('MAIL_ADMIN_ADDRESS') || configuredAdminEmail || this.required('MAIL_USERNAME'),
      appName,
      from: {
        name: fromNameValue.replace(/\$\{APP_NAME\}/g, appName),
        address: this.required('MAIL_FROM_ADDRESS'),
      },
    };
  }

  private required(key: string) {
    const value = this.config.get<string>(key)?.trim();
    if (!value) throw new Error(`${key} is not configured`);
    return value;
  }

  private adminText(enquiry: ServiceEnquiryMail) {
    return `New service enquiry\n\nName: ${enquiry.name}\nEmail: ${enquiry.email}\nPhone: ${enquiry.phone}\nService: ${enquiry.serviceTitle}\n\nMessage:\n${enquiry.message}`;
  }

  private customerText(enquiry: ServiceEnquiryMail, appName: string) {
    return `Hi ${enquiry.name},\n\nThank you for your enquiry about ${enquiry.serviceTitle}. Our team has received your message and will contact you as soon as possible.\n\nYour message:\n${enquiry.message}\n\nRegards,\n${appName}`;
  }

  private adminHtml(enquiry: ServiceEnquiryMail) {
    const rows = [
      ['Name', enquiry.name], ['Email', enquiry.email], ['Phone', enquiry.phone],
      ['Service', enquiry.serviceTitle],
    ];
    return this.template(
      'New service enquiry',
      'A customer submitted an enquiry from a service detail page.',
      rows,
      enquiry.message,
      'Reply to this email to contact the customer.',
    );
  }

  private customerHtml(enquiry: ServiceEnquiryMail, appName: string) {
    return this.template(
      `Thanks, ${enquiry.name}`,
      `We received your enquiry about ${enquiry.serviceTitle}. Our team will contact you as soon as possible.`,
      [['Service', enquiry.serviceTitle], ['Phone', enquiry.phone], ['Email', enquiry.email]],
      enquiry.message,
      `Regards, ${appName}`,
    );
  }

  private template(title: string, intro: string, rows: string[][], message: string, footer: string) {
    const detailRows = rows.map(([label, value]) => `<tr><td style="padding:9px 12px;color:#617386;border-bottom:1px solid #e5edf4;width:130px">${this.escape(label)}</td><td style="padding:9px 12px;color:#021e3f;border-bottom:1px solid #e5edf4;font-weight:600">${this.escape(value)}</td></tr>`).join('');
    return `<!doctype html><html><body style="margin:0;background:#f3f8fc;font-family:Arial,sans-serif;color:#021e3f"><div style="padding:32px 16px"><div style="max-width:640px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #dbe8f2"><div style="background:#021e3f;padding:26px 30px"><div style="color:#f8ce75;font-size:13px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase">Promise4u</div><h1 style="margin:8px 0 0;color:#fff;font-family:Georgia,serif;font-size:30px;font-weight:400">${this.escape(title)}</h1></div><div style="padding:30px"><p style="margin:0 0 22px;line-height:1.7;color:#29445e">${this.escape(intro)}</p><table role="presentation" style="width:100%;border-collapse:collapse;background:#f8fbfe;border:1px solid #e5edf4">${detailRows}</table><h2 style="font-size:16px;margin:26px 0 10px">Message</h2><div style="white-space:pre-wrap;line-height:1.7;padding:16px;background:#f8fbfe;border-left:4px solid #2b8b75;color:#29445e">${this.escape(message)}</div><p style="margin:24px 0 0;color:#617386;font-size:14px">${this.escape(footer)}</p></div></div></div></body></html>`;
  }

  private escape(value: string) {
    return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character] || character);
  }
}
