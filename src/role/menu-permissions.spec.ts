import { RoleService } from './role.service';

describe('Dynamic menu permissions', () => {
  it('shows one CMS page permission group and preserves permissions from both old subjects', async () => {
    const db: any = {
      menu: { findMany: jest.fn().mockResolvedValue([
        { id: 1n, parentId: null, name: 'CMS', slug: 'cms', actions: [] },
        { id: 2n, parentId: 1n, name: 'Pages', slug: 'pages', actions: ['view', 'add', 'edit', 'delete'] },
        { id: 3n, parentId: null, name: 'Page Management', slug: 'page-management', actions: ['view', 'add', 'edit', 'delete'] },
      ]) },
      role: { findUnique: jest.fn().mockResolvedValue({ permissions: [
        { permission: { action: 'view', subject: 'pages' } },
        { permission: { action: 'view', subject: 'page-management' } },
        { permission: { action: 'edit', subject: 'pages' } },
      ] }) },
    };
    const service = new RoleService(db);
    const tree = await service.menuPermissions();
    expect(tree.data).toHaveLength(1);
    expect(tree.data[0].menus[0].name).toBe('Pages');
    expect(tree.data[0].menus[0].permissions[0].key).toBe('view:page-management');
    expect((await service.rolePermissions('1')).data).toEqual(['view:page-management', 'edit:page-management']);
  });
  it('uses configured actions including custom actions and empty selections', async () => {
    const db: any = { menu: { findMany: jest.fn().mockResolvedValue([
      { id: 1n, parentId: null, name: 'Settings', slug: 'settings', actions: [] },
      { id: 2n, parentId: 1n, name: 'Users', slug: 'users', actions: ['view', 'export'] },
      { id: 3n, parentId: null, name: 'Empty', slug: 'empty', actions: [] },
    ]) } };
    const result = await new RoleService(db).menuPermissions();
    expect(result.data[0].permissions).toEqual([]);
    expect(result.data[0].menus[0].permissions.map((p: any) => p.key)).toEqual(['view:users', 'export:users']);
    expect(result.data[1].permissions).toEqual([]);
  });
  it('only assigns actions currently configured for an active menu', async () => {
    const db: any = {
      role: { findUnique: jest.fn().mockResolvedValue({ id: 1 }) },
      menu: { findMany: jest.fn().mockResolvedValue([{ slug: 'users', actions: ['view', 'export'] }]) },
      permission: { upsert: jest.fn().mockResolvedValue({ id: 7 }) },
      rolePermission: { deleteMany: jest.fn(), createMany: jest.fn() },
      $transaction: jest.fn(),
    };
    await new RoleService(db).updatePermissions({ roleId: '1', permissionKeys: ['export:users', 'delete:users', 'view:missing'] });
    expect(db.permission.upsert).toHaveBeenCalledTimes(1);
    expect(db.permission.upsert.mock.calls[0][0].create.action).toBe('export');
  });
});
