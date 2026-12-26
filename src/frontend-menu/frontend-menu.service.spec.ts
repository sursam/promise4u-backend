import { BadRequestException, ConflictException } from '@nestjs/common';
import { FrontendMenuStatus, FrontendMenuTarget, FrontendMenuType } from '@prisma/client';
import { FrontendMenuService } from './frontend-menu.service';

describe('FrontendMenuService', () => {
  let db: any;
  let service: FrontendMenuService;

  beforeEach(() => {
    db = {
      frontendMenu: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      page: { findFirst: jest.fn(), findMany: jest.fn() },
      menu: { findUnique: jest.fn() },
      userRole: { findMany: jest.fn() },
      $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
    };
    service = new FrontendMenuService(db);
  });

  it('returns a sorted public parent/child tree with resolved page URLs', async () => {
    db.frontendMenu.findMany.mockResolvedValue([
      { id: 1n, title: 'Services', type: FrontendMenuType.page, page: { slug: 'services' }, url: null, target: FrontendMenuTarget.self, parentId: null, sortOrder: 0 },
      { id: 2n, title: 'Heavy Transport', type: FrontendMenuType.custom_url, page: null, url: '/services/heavy', target: FrontendMenuTarget.self, parentId: 1n, sortOrder: 0 },
    ]);

    const response = await service.publicMenu();

    expect(response.menus).toHaveLength(1);
    expect(response.menus[0]).toMatchObject({ title: 'Services', url: '/services' });
    expect(response.menus[0].children[0]).toMatchObject({ title: 'Heavy Transport', url: '/services/heavy' });
  });

  it('rejects a circular relationship in a bulk reorder', async () => {
    db.frontendMenu.findMany.mockResolvedValue([
      { id: 1n, parentId: null },
      { id: 2n, parentId: 1n },
    ]);

    await expect(service.reorder({ items: [
      { id: '1', parentId: '2', sortOrder: 0 },
      { id: '2', parentId: '1', sortOrder: 0 },
    ] })).rejects.toThrow(BadRequestException);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('does not delete a parent that still has children', async () => {
    db.frontendMenu.findUnique.mockResolvedValue({
      id: 1n,
      pageId: null,
      parentId: null,
      page: null,
      parent: null,
      _count: { children: 1 },
    });

    await expect(service.delete('1')).rejects.toThrow(ConflictException);
    expect(db.frontendMenu.delete).not.toHaveBeenCalled();
  });

  it('updates status without deleting the menu item', async () => {
    const menu = { id: 1n, pageId: null, parentId: null, page: null, parent: null, _count: { children: 0 } };
    db.frontendMenu.findUnique.mockResolvedValue(menu);
    db.frontendMenu.update.mockResolvedValue({ ...menu, status: FrontendMenuStatus.inactive });

    await service.updateStatus('1', { status: FrontendMenuStatus.inactive });

    expect(db.frontendMenu.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 1n },
      data: { status: FrontendMenuStatus.inactive },
    }));
  });
});
