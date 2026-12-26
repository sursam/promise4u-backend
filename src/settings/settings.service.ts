import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { unlink } from 'fs/promises';
import { resolve, sep } from 'path';
import sanitizeHtml from 'sanitize-html';
import { PrismaService } from '../../prisma/prisma.service';
import { menuActions, menuSubject } from '../menu/menu-actions';
import { UpdateSocialSettingsDto } from './dto/social-settings.dto';
import { UpdateSiteSettingsDto } from './dto/site-settings.dto';
import { UpdateCounterSettingsDto } from './dto/counter-settings.dto';

const SOCIAL_SETTINGS_KEY = 'social_settings';
const SITE_SETTINGS_KEY = 'site_settings';
const COUNTER_SETTINGS_KEY = 'counter_settings';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async authorize(user: { id: bigint; status: number }, action: string, menuSlug = 'socials') {
    if (user.status !== 1) throw new ForbiddenException();
    const roles = await this.prisma.userRole.findMany({
      where: { userId: user.id },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (roles.some(({ role }) => role.isActive && role.name === 'Super Admin')) return;

    const menu = await this.prisma.menu.findUnique({ where: { slug: menuSlug } });
    const subject = menuSubject(menu?.slug || menuSlug);
    const allowed = Boolean(
      menu?.isActive &&
        menuActions(menu).includes(action) &&
        roles.some(({ role }) =>
          role.isActive &&
          role.permissions.some(({ permission }) =>
            permission.subject === subject && permission.action === action,
          ),
        ),
    );
    if (!allowed) throw new ForbiddenException('You do not have permission to manage these settings');
  }

  async getSocials() {
    const setting = await this.prisma.setting.findUnique({ where: { key: SOCIAL_SETTINGS_KEY } });
    return {
      status: 200,
      socialSettings: Array.isArray(setting?.value) ? setting.value : [],
    };
  }

  async updateSocials(dto: UpdateSocialSettingsDto) {
    const socialSettings = dto.socialSettings.map((item) => ({
      iconClassName: item.iconClassName.trim(),
      iconName: item.iconName.trim(),
      url: item.url.trim(),
    }));
    await this.prisma.setting.upsert({
      where: { key: SOCIAL_SETTINGS_KEY },
      update: { value: socialSettings as Prisma.InputJsonValue },
      create: { key: SOCIAL_SETTINGS_KEY, value: socialSettings as Prisma.InputJsonValue },
    });
    return { status: 200, message: 'Social settings updated successfully', socialSettings };
  }

  async getCounters() {
    const setting = await this.prisma.setting.findUnique({ where: { key: COUNTER_SETTINGS_KEY } });
    return {
      status: 200,
      counterSettings: Array.isArray(setting?.value) ? setting.value : [],
    };
  }

  async updateCounters(dto: UpdateCounterSettingsDto) {
    const counterSettings = dto.counterSettings.map((item) => ({
      icon: item.icon.trim(),
      value: item.value.trim(),
      suffix: (item.suffix || '').trim(),
      label: item.label.trim(),
      status: item.status || 'active',
    }));
    await this.prisma.setting.upsert({
      where: { key: COUNTER_SETTINGS_KEY },
      update: { value: counterSettings as Prisma.InputJsonValue },
      create: { key: COUNTER_SETTINGS_KEY, value: counterSettings as Prisma.InputJsonValue },
    });
    return { status: 200, message: 'Counter settings updated successfully', counterSettings };
  }

  async getSiteSettings() {
    const setting = await this.prisma.setting.findUnique({ where: { key: SITE_SETTINGS_KEY } });
    return { status: 200, siteSettings: this.normalizeSiteSettings(setting?.value) };
  }

  async updateSiteSettings(
    dto: UpdateSiteSettingsDto,
    siteLogo?: Express.Multer.File,
    footerLogo?: Express.Multer.File,
    defaultBanner?: Express.Multer.File,
  ) {
    const setting = await this.prisma.setting.findUnique({ where: { key: SITE_SETTINGS_KEY } });
    const current = this.normalizeSiteSettings(setting?.value);
    const uploadedLogo = siteLogo ? `/uploads/page-images/${siteLogo.filename}` : null;
    const nextLogo = uploadedLogo || (dto.removeSiteLogo ? null : current.header.siteLogo);

    const uploadedFooterLogo = footerLogo ? `/uploads/page-images/${footerLogo.filename}` : null;
    const nextFooterLogo = uploadedFooterLogo || (dto.removeFooterLogo ? null : current.footer.footerLogo);

    const uploadedDefaultBanner = defaultBanner ? `/uploads/page-images/${defaultBanner.filename}` : null;
    const nextDefaultBanner = uploadedDefaultBanner || (dto.removeDefaultBanner ? null : current.pages.defaultBanner);

    const siteSettings = {
      header: {
        address: dto.headerAddress.trim(),
        email: dto.headerEmail.trim(),
        phone: dto.headerPhone.trim(),
        siteLogo: nextLogo,
        siteLogoAlt: dto.siteLogoAlt !== undefined ? dto.siteLogoAlt.trim() : (current.header.siteLogoAlt || ''),
      },
      footer: {
        title: dto.footerTitle.trim(),
        description: this.sanitizeRichText(dto.footerDescription),
        copyright: this.sanitizeRichText(dto.footerCopyright),
        phone: dto.footerPhone.trim(),
        email: dto.footerEmail.trim(),
        address: dto.footerAddress.trim(),
        footerLogo: nextFooterLogo,
      },
      pages: {
        defaultBanner: nextDefaultBanner,
      },
    };
    try {
      await this.prisma.setting.upsert({
        where: { key: SITE_SETTINGS_KEY },
        update: { value: siteSettings as Prisma.InputJsonValue },
        create: { key: SITE_SETTINGS_KEY, value: siteSettings as Prisma.InputJsonValue },
      });
      if ((uploadedLogo || dto.removeSiteLogo) && current.header.siteLogo) {
        await this.removeImage(current.header.siteLogo);
      }
      if ((uploadedFooterLogo || dto.removeFooterLogo) && current.footer.footerLogo) {
        await this.removeImage(current.footer.footerLogo);
      }
      if ((uploadedDefaultBanner || dto.removeDefaultBanner) && current.pages.defaultBanner) {
        await this.removeImage(current.pages.defaultBanner);
      }
      return { status: 200, message: 'Site settings updated successfully', siteSettings };
    } catch (error) {
      if (uploadedLogo) await this.removeImage(uploadedLogo);
      if (uploadedFooterLogo) await this.removeImage(uploadedFooterLogo);
      if (uploadedDefaultBanner) await this.removeImage(uploadedDefaultBanner);
      throw error;
    }
  }

  private normalizeSiteSettings(value: Prisma.JsonValue | null | undefined) {
    const data = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, any> : {};
    const header = data.header && typeof data.header === 'object' ? data.header : {};
    const footer = data.footer && typeof data.footer === 'object' ? data.footer : {};
    const pages = data.pages && typeof data.pages === 'object' ? data.pages : {};
    return {
      header: {
        address: typeof header.address === 'string' ? header.address : '',
        email: typeof header.email === 'string' ? header.email : '',
        phone: typeof header.phone === 'string' ? header.phone : '',
        siteLogo: typeof header.siteLogo === 'string' ? header.siteLogo : null,
        siteLogoAlt: typeof header.siteLogoAlt === 'string' ? header.siteLogoAlt : '',
      },
      footer: {
        title: typeof footer.title === 'string' ? footer.title : '',
        description: typeof footer.description === 'string' ? footer.description : '',
        copyright: typeof footer.copyright === 'string' ? footer.copyright : '',
        phone: typeof footer.phone === 'string' ? footer.phone : '',
        email: typeof footer.email === 'string' ? footer.email : '',
        address: typeof footer.address === 'string' ? footer.address : '',
        footerLogo: typeof footer.footerLogo === 'string' ? footer.footerLogo : null,
      },
      pages: {
        defaultBanner: typeof pages.defaultBanner === 'string' ? pages.defaultBanner : null,
      },
    };
  }

  private sanitizeRichText(value: string) {
    return sanitizeHtml(value, {
      allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'a'],
      allowedAttributes: { a: ['href', 'target', 'rel'] },
      allowedSchemes: ['http', 'https', 'mailto', 'tel'],
      transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
    }).trim();
  }

  private async removeImage(imagePath?: string | null) {
    if (!imagePath?.startsWith('/uploads/page-images/')) return;
    const root = resolve(process.cwd(), 'uploads', 'page-images');
    const target = resolve(process.cwd(), imagePath.replace(/^\/+/, ''));
    if (!target.startsWith(`${root}${sep}`)) return;
    try { await unlink(target); } catch (error: any) { if (error?.code !== 'ENOENT') throw error; }
  }
}
