jest.mock('sanitize-html', () => ({ __esModule: true, default: (value: string) => value }));
import { PageService } from './page.service';

describe('Unified CMS page access', () => {
  for (const subject of ['pages', 'page-management']) {
    it(`honours existing ${subject} role assignments without allowing extra actions`, async () => {
      const db = {
        userRole: { findMany: jest.fn().mockResolvedValue([{ role: { isActive: true, name: 'Admin', permissions: [{ permission: { action: 'view', subject } }] } }]) },
        menu: { findUnique: jest.fn().mockResolvedValue({ slug: 'pages', isActive: true, actions: ['view', 'edit'] }) },
      };
      const service = new PageService(db as any, {} as any);
      await expect(service.authorize({ id: 1n, status: 1 }, 'view')).resolves.toBeUndefined();
      await expect(service.authorize({ id: 1n, status: 1 }, 'edit')).rejects.toThrow('permission');
      await expect(service.authorize({ id: 1n, status: 0 }, 'view')).rejects.toThrow();
    });
  }
});
