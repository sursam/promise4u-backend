import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CustomField, CustomFieldGroup, CustomFieldType, Prisma } from '@prisma/client';
import sanitizeHtml from 'sanitize-html';
import { PrismaService } from '../../prisma/prisma.service';

type FieldWithValues = CustomField & {
  values: { value: Prisma.JsonValue }[];
  pages: { group: CustomFieldGroup | null }[];
};
type DbClient = PrismaService | Prisma.TransactionClient;

@Injectable()
export class PageCustomFieldService {
  constructor(private readonly prisma: PrismaService) {}

  async getForPage(pageId: bigint) {
    const page = await this.prisma.page.findFirst({ where: { id: pageId, deletedAt: null }, select: { id: true } });
    if (!page) throw new NotFoundException('Page not found');
    const fields = await this.prisma.customField.findMany({
      where: { status: 'active', pages: { some: { pageId } } },
      include: {
        values: { where: { pageId }, select: { value: true }, take: 1 },
        pages: { where: { pageId }, select: { group: true }, take: 1 },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return fields
      .filter((field) => !field.pages[0]?.group || field.pages[0].group?.status === 'active')
      .sort((left, right) => {
        const leftGroup = left.pages[0]?.group;
        const rightGroup = right.pages[0]?.group;
        return (leftGroup?.sortOrder ?? 999999) - (rightGroup?.sortOrder ?? 999999) ||
          (leftGroup?.name || '').localeCompare(rightGroup?.name || '') ||
          left.sortOrder - right.sortOrder;
      })
      .map((field) => this.serializeField(field));
  }

  async saveValues(
    pageId: bigint,
    submitted: Record<string, unknown> | undefined,
    files: Express.Multer.File[],
    client: DbClient,
  ) {
    const fields = await client.customField.findMany({
      where: { status: 'active', pages: { some: { pageId } } },
      include: {
        values: { where: { pageId }, select: { value: true }, take: 1 },
        pages: { where: { pageId }, select: { group: true }, take: 1 },
      },
      orderBy: { sortOrder: 'asc' },
    });
    const activeFields = fields.filter((field) => !field.pages[0]?.group || field.pages[0].group?.status === 'active');
    const definitions = new Map(activeFields.map((field) => [field.name, field]));
    for (const key of Object.keys(submitted || {})) {
      if (!definitions.has(key)) throw new BadRequestException(`Custom field ${key} is not active or assigned to this page`);
    }
    for (const file of files) {
      const name = this.fileFieldName(file.fieldname);
      if (name && !definitions.has(name)) {
        throw new BadRequestException(`Custom field ${name} is not active or assigned to this page`);
      }
    }

    for (const field of activeFields) {
      const fieldFiles = files.filter((file) => this.fileFieldName(file.fieldname) === field.name);
      const hasSubmittedValue = Boolean(submitted && Object.prototype.hasOwnProperty.call(submitted, field.name));
      const existingValue = field.values[0]?.value;
      let raw = hasSubmittedValue ? submitted![field.name] : existingValue;
      if (fieldFiles.length) {
        if (field.type === CustomFieldType.repeater) {
          raw = this.applyRepeaterFiles(field, raw, fieldFiles);
        } else {
          this.validateFiles(field, fieldFiles);
          raw = field.type === CustomFieldType.gallery
            ? fieldFiles.map((file) => this.filePath(file))
            : this.filePath(fieldFiles[0]);
        }
      }
      const value = this.validateValue(field, raw);
      if (!hasSubmittedValue && !fieldFiles.length) continue;
      await client.pageCustomFieldValue.upsert({
        where: { pageId_customFieldId: { pageId, customFieldId: field.id } },
        create: { pageId, customFieldId: field.id, value: this.json(value) },
        update: { value: this.json(value) },
      });
    }
  }

  private validateValue(field: CustomField, value: unknown): unknown {
    const empty = value === undefined || value === null || value === '' ||
      (Array.isArray(value) && value.length === 0) ||
      (field.type === CustomFieldType.checkbox && value !== true);
    if (empty) {
      if (field.isRequired) throw new BadRequestException(`${field.label} is required`);
      return null;
    }
    const options = Array.isArray(field.options) ? field.options as { value?: unknown }[] : [];
    const allowed = new Set(options.map(({ value: optionValue }) => String(optionValue)));
    switch (field.type) {
      case CustomFieldType.number: {
        const number = Number(value);
        if (!Number.isFinite(number)) throw new BadRequestException(`${field.label} must be a valid number`);
        return number;
      }
      case CustomFieldType.email:
        if (typeof value !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          throw new BadRequestException(`${field.label} must be a valid email address`);
        }
        return value.trim();
      case CustomFieldType.url:
        if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) {
          throw new BadRequestException(`${field.label} must be a valid http:// or https:// URL`);
        }
        try { new URL(value); } catch { throw new BadRequestException(`${field.label} must be a valid URL`); }
        return value.trim();
      case CustomFieldType.date:
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
          throw new BadRequestException(`${field.label} must be a valid date`);
        }
        return value;
      case CustomFieldType.datetime:
        if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
          throw new BadRequestException(`${field.label} must be a valid date and time`);
        }
        return value;
      case CustomFieldType.checkbox:
        if (typeof value !== 'boolean') throw new BadRequestException(`${field.label} must be true or false`);
        return value;
      case CustomFieldType.select:
      case CustomFieldType.radio:
        if (!allowed.has(String(value))) throw new BadRequestException(`${field.label} contains an invalid option`);
        return String(value);
      case CustomFieldType.multi_select:
        if (!Array.isArray(value) || value.some((item) => !allowed.has(String(item)))) {
          throw new BadRequestException(`${field.label} contains an invalid option`);
        }
        return value.map(String);
      case CustomFieldType.gallery:
        if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
          throw new BadRequestException(`${field.label} must contain valid media references`);
        }
        return value;
      case CustomFieldType.image:
      case CustomFieldType.file:
        if (typeof value !== 'string') throw new BadRequestException(`${field.label} must contain a valid media reference`);
        return value;
      case CustomFieldType.rich_text:
        if (typeof value !== 'string') throw new BadRequestException(`${field.label} must be text`);
        return this.richText(value, field.label, field.isRequired);
      case CustomFieldType.repeater:
        return this.validateRepeater(field, value);
      case CustomFieldType.color:
        if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) {
          throw new BadRequestException(`${field.label} must be a six-digit color value`);
        }
        return value;
      default:
        if (typeof value !== 'string') throw new BadRequestException(`${field.label} must be text`);
        return value.trim();
    }
  }

  private validateRepeater(field: CustomField, value: unknown) {
    if (!Array.isArray(value)) throw new BadRequestException(`${field.label} must be a list of rows`);
    const definitions = Array.isArray(field.repeaterFields) ? field.repeaterFields as any[] : [];
    return value.map((row, index) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        throw new BadRequestException(`${field.label} row ${index + 1} is invalid`);
      }
      const record = row as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        if (!definitions.some((definition) => definition.name === key)) {
          throw new BadRequestException(`${field.label} row contains an unknown field`);
        }
      }
      const result: Record<string, unknown> = {};
      for (const definition of definitions) {
        result[definition.name] = this.validateValue(
          { ...field, label: `${field.label}: ${definition.label}`, type: definition.type, isRequired: Boolean(definition.required), options: definition.options || null } as CustomField,
          record[definition.name],
        );
      }
      return result;
    });
  }

  private validateFiles(field: CustomField, files: Express.Multer.File[]) {
    const uploadTypes = new Set<CustomFieldType>([
      CustomFieldType.image,
      CustomFieldType.gallery,
      CustomFieldType.file,
    ]);
    if (!uploadTypes.has(field.type)) {
      throw new BadRequestException(`${field.label} does not accept uploads`);
    }
    if (field.type !== CustomFieldType.gallery && files.length > 1) {
      throw new BadRequestException(`${field.label} accepts only one file`);
    }
    const imageTypes = new Set<CustomFieldType>([CustomFieldType.image, CustomFieldType.gallery]);
    if (imageTypes.has(field.type) && files.some((file) => !file.mimetype.startsWith('image/'))) {
      throw new BadRequestException(`${field.label} accepts image files only`);
    }
  }

  private applyRepeaterFiles(field: CustomField, value: unknown, files: Express.Multer.File[]) {
    if (!Array.isArray(value)) throw new BadRequestException(`${field.label} must contain repeater rows before uploading files`);
    const rows = value.map((row) => ({ ...(row as Record<string, unknown>) }));
    const definitions = Array.isArray(field.repeaterFields) ? field.repeaterFields as any[] : [];
    const grouped = new Map<string, Express.Multer.File[]>();
    for (const file of files) {
      const match = file.fieldname.match(/^customField\.[^.]+\.(\d+)\.([a-z][a-z0-9_]*)$/);
      if (!match) throw new BadRequestException(`Invalid repeater upload for ${field.label}`);
      const key = `${match[1]}.${match[2]}`;
      grouped.set(key, [...(grouped.get(key) || []), file]);
    }
    for (const [key, groupedFiles] of grouped) {
      const [rowText, subFieldName] = key.split('.');
      const rowIndex = Number(rowText);
      const definition = definitions.find((item) => item.name === subFieldName);
      if (!rows[rowIndex] || !definition || !['image', 'gallery', 'file'].includes(definition.type)) {
        throw new BadRequestException(`Invalid repeater media field for ${field.label}`);
      }
      this.validateFiles({ ...field, label: `${field.label}: ${definition.label}`, type: definition.type } as CustomField, groupedFiles);
      rows[rowIndex][subFieldName] = definition.type === 'gallery'
        ? groupedFiles.map((file) => this.filePath(file))
        : this.filePath(groupedFiles[0]);
    }
    return rows;
  }

  private richText(value: string, label: string, required: boolean) {
    const clean = sanitizeHtml(value, {
      allowedTags: ['p','br','strong','b','em','i','u','s','h2','h3','h4','ul','ol','li','blockquote','a'],
      allowedAttributes: { a: ['href','target','rel'] },
      allowedSchemes: ['http','https','mailto','tel'],
      transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
    }).trim();
    const text = clean.replace(/<br\s*\/?\s*>/gi, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, '').trim();
    if (required && !text) throw new BadRequestException(`${label} is required`);
    return clean || null;
  }

  private serializeField(field: FieldWithValues) {
    const { values, pages, ...definition } = field;
    const group = pages[0]?.group;
    return {
      ...definition,
      value: values[0]?.value ?? null,
      group: group ? {
        id: group.id,
        uuid: group.uuid,
        name: group.name,
        sortOrder: group.sortOrder,
      } : null,
    };
  }

  private fileFieldName(fieldName: string) {
    const match = fieldName.match(/^customField\.(.+)$/);
    return match?.[1].split('.')[0];
  }

  private filePath(file: Express.Multer.File) {
    return `/uploads/page-images/${file.filename}`;
  }

  private json(value: unknown): Prisma.InputJsonValue | typeof Prisma.JsonNull {
    return value === null || value === undefined ? Prisma.JsonNull : value as Prisma.InputJsonValue;
  }
}
