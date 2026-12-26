import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { MenuService } from './menu.service';
import { SaveMenuDto } from './menu.dto';

describe('MenuService', () => {
  const dto: SaveMenuDto = { id: '1', name: 'Users', slug: 'users', link: 'users', icon: 'group', order: 0, isActive: true, display: true, actions: ['view', 'export'] };
  let db: any;
  let service: MenuService;
  beforeEach(() => {
    db = { menu: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn(), update: jest.fn(), create: jest.fn(), delete: jest.fn() }, permission: { deleteMany: jest.fn() }, userRole: { findMany: jest.fn() } };
    db.$transaction = (callback: any) => callback(db);
    service = new MenuService(db);
  });
  it('rejects circular parenting before updating', async () => {
    db.menu.findUnique.mockResolvedValueOnce({ id: 1n, slug: 'users' }).mockResolvedValueOnce({ id: 2n, parentId: 1n });
    await expect(service.save({ ...dto, parentId: '2' })).rejects.toThrow(BadRequestException);
    expect(db.menu.update).not.toHaveBeenCalled();
  });
  it('preserves permission identifiers', async () => {
    db.menu.findUnique.mockResolvedValue({ id: 1n, slug: 'users' });
    await expect(service.save({ ...dto, slug: 'renamed' })).rejects.toThrow('slug cannot be changed');
  });
  it('persists custom actions and revokes removed assignments', async () => {
    db.menu.findUnique.mockResolvedValue({ id: 1n, slug: 'users' });
    db.menu.update.mockResolvedValue({ id: 1n, slug: 'users' });
    await service.save(dto);
    expect(db.menu.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ actions: ['view', 'export'] }) }));
    expect(db.permission.deleteMany).toHaveBeenCalledWith({ where: { subject: 'users', action: { notIn: ['view', 'export'] } } });
  });
  it('does not cascade-delete child menus', async () => {
    db.menu.findUnique.mockResolvedValue({ id: 1n, slug: 'settings' });
    db.menu.count.mockResolvedValue(1);
    await expect(service.delete('1')).rejects.toThrow('child menus first');
    expect(db.menu.delete).not.toHaveBeenCalled();
  });
  it('deletes permissions with a leaf menu', async () => {
    db.menu.findUnique.mockResolvedValue({ id: 1n, slug: 'users' });
    db.menu.count.mockResolvedValue(0);
    await service.delete('1');
    expect(db.permission.deleteMany).toHaveBeenCalledWith({ where: { subject: 'users' } });
    expect(db.menu.delete).toHaveBeenCalledWith({ where: { id: 1n } });
  });
  it('rejects unauthorized users', async () => {
    db.userRole.findMany.mockResolvedValue([]);
    db.menu.findUnique.mockResolvedValue({ isActive: true, slug: 'menu-management', actions: ['view'] });
    await expect(service.authorize({ id: 1n, status: 1 }, 'delete')).rejects.toThrow(ForbiddenException);
  });
  it('allows active super admins', async () => {
    db.userRole.findMany.mockResolvedValue([{ role: { name: 'Super Admin', isActive: true } }]);
    await expect(service.authorize({ id: 1n, status: 1 }, 'add')).resolves.toBeUndefined();
  });
});
