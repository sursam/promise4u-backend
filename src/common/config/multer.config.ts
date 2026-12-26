import { diskStorage, Options } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';
import { BadRequestException } from '@nestjs/common';

const uploadPath = './uploads/profile-images';
const activityUploadPath = './uploads/activity-attachments';
const pageImageUploadPath = './uploads/page-images';
const locationImageUploadPath = './uploads/location-images';
const serviceImageUploadPath = './uploads/service-images';

if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

if (!fs.existsSync(activityUploadPath)) {
  fs.mkdirSync(activityUploadPath, { recursive: true });
}

if (!fs.existsSync(pageImageUploadPath)) {
  fs.mkdirSync(pageImageUploadPath, { recursive: true });
}

if (!fs.existsSync(locationImageUploadPath)) {
  fs.mkdirSync(locationImageUploadPath, { recursive: true });
}

if (!fs.existsSync(serviceImageUploadPath)) {
  fs.mkdirSync(serviceImageUploadPath, { recursive: true });
}

export const multerConfig = {
  storage: diskStorage({
    destination: uploadPath,
    filename: (req, file, cb) => {
      const fileName =
        Date.now() +
        '-' +
        Math.round(Math.random() * 1e9) +
        extname(file.originalname);

      cb(null, fileName);
    },
  }),
};

export const activityAttachmentMulterConfig = {
  storage: diskStorage({
    destination: activityUploadPath,
    filename: (req, file, cb) => {
      const fileName =
        Date.now() +
        '-' +
        Math.round(Math.random() * 1e9) +
        extname(file.originalname);

      cb(null, fileName);
    },
  }),
};

const pageImageExtensions = new Set(['.webp', '.jpg', '.jpeg', '.png']);
const pageImageMimeTypes = new Set(['image/webp', 'image/jpeg', 'image/png']);
const pageContentExtensions = new Set([
  '.webp', '.jpg', '.jpeg', '.png', '.gif', '.pdf', '.doc', '.docx', '.txt', '.csv',
]);
const pageContentMimeTypes = new Set([
  'image/webp', 'image/jpeg', 'image/png', 'image/gif', 'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain', 'text/csv',
]);

export const pageContentMulterConfig: Options = {
  storage: diskStorage({
    destination: pageImageUploadPath,
    filename: (req, file, cb) => {
      const extension = extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 50 },
  fileFilter: (req, file, cb) => {
    const extension = extname(file.originalname).toLowerCase();
    if (!pageContentExtensions.has(extension) || !pageContentMimeTypes.has(file.mimetype)) {
      return cb(new BadRequestException('Unsupported page upload type or file larger than 5 MB'));
    }
    cb(null, true);
  },
};

export const pageImageMulterConfig: Options = {
  storage: diskStorage({
    destination: pageImageUploadPath,
    filename: (req, file, cb) => {
      const extension = extname(file.originalname).toLowerCase();
      const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
      cb(null, fileName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const extension = extname(file.originalname).toLowerCase();
    if (
      !pageImageExtensions.has(extension) ||
      !pageImageMimeTypes.has(file.mimetype)
    ) {
      return cb(
        new BadRequestException(
          'Only WebP, JPEG, and PNG images up to 5 MB are allowed',
        ),
      );
    }
    cb(null, true);
  },
};

export const siteSettingsImageMulterConfig: Options = {
  ...pageImageMulterConfig,
  fileFilter: (req, file, cb) => {
    const extension = extname(file.originalname).toLowerCase();
    const isLogo = ['siteLogo', 'footerLogo'].includes(file.fieldname);
    const isSvg = isLogo && extension === '.svg' && file.mimetype === 'image/svg+xml';
    if (!isSvg && !(pageImageExtensions.has(extension) && pageImageMimeTypes.has(file.mimetype))) {
      return cb(new BadRequestException(isLogo
        ? 'Only SVG, WebP, JPEG, and PNG logos up to 5 MB are allowed'
        : 'Only WebP, JPEG, and PNG images up to 5 MB are allowed'));
    }
    cb(null, true);
  },
};

export const partnerLogoMulterConfig: Options = {
  ...pageImageMulterConfig,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const extension = extname(file.originalname).toLowerCase();
    const isSvg = extension === '.svg' && file.mimetype === 'image/svg+xml';
    if (!isSvg && !(pageImageExtensions.has(extension) && pageImageMimeTypes.has(file.mimetype))) {
      return cb(new BadRequestException('Only SVG, WebP, JPEG, and PNG logos up to 5 MB are allowed'));
    }
    cb(null, true);
  },
};

export const locationImageMulterConfig: Options = {
  storage: diskStorage({
    destination: locationImageUploadPath,
    filename: (req, file, cb) => {
      const extension = extname(file.originalname).toLowerCase();
      const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
      cb(null, fileName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const extension = extname(file.originalname).toLowerCase();
    if (
      !pageImageExtensions.has(extension) ||
      !pageImageMimeTypes.has(file.mimetype)
    ) {
      return cb(
        new BadRequestException(
          'Only WebP, JPEG, and PNG images up to 5 MB are allowed',
        ),
      );
    }
    cb(null, true);
  },
};

export const serviceImageMulterConfig: Options = {
  storage: diskStorage({
    destination: serviceImageUploadPath,
    filename: (req, file, cb) => {
      const extension = extname(file.originalname).toLowerCase();
      const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
      cb(null, fileName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const extension = extname(file.originalname).toLowerCase();
    if (
      !pageImageExtensions.has(extension) ||
      !pageImageMimeTypes.has(file.mimetype)
    ) {
      return cb(
        new BadRequestException(
          'Only WebP, JPEG, and PNG images up to 5 MB are allowed',
        ),
      );
    }
    cb(null, true);
  },
};

