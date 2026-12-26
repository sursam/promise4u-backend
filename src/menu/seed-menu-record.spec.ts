import { ensureSeedMenu } from '../../prisma/seed-menu-record';

describe('Idempotent base menu seeding', () => {
  const definition = { name: 'Custom Field Groups', link: 'custom-field-groups', isActive: true, display: true, submenu: [] };
  it('reuses a slug even when its label or link differs, preserving ID and settings', async () => {
    const existing = { id: 42n, name: 'Custom Field Group', slug: 'custom-field-groups', link: 'old-path', actions: ['view'], isActive: false };
    const db = { menu: { findUnique: jest.fn().mockResolvedValue(existing), upsert: jest.fn() } };
    expect(await ensureSeedMenu(db, definition, 'custom-field-groups', 1n, 0)).toBe(existing);
    expect(db.menu.upsert).not.toHaveBeenCalled();
  });
  it('preserves legacy identity when the name/link already exists with another slug', async () => {
    const existing = { id: 43n, slug: 'legacy-groups' };
    const db = { menu: { findUnique: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(existing), upsert: jest.fn() } };
    expect(await ensureSeedMenu(db, definition, 'custom-field-groups', 1n, 0)).toBe(existing);
    expect(db.menu.upsert).not.toHaveBeenCalled();
  });
  it('creates a missing menu once and reuses it on the second run', async () => {
    let saved: any = null;
    const db = { menu: {
      findUnique: jest.fn(async () => saved),
      upsert: jest.fn(async ({ create }) => (saved = { ...create, id: 44n })),
    } };
    const first = await ensureSeedMenu(db, definition, 'custom-field-groups', 1n, 0);
    const second = await ensureSeedMenu(db, definition, 'custom-field-groups', 1n, 0);
    expect(second.id).toBe(first.id);
    expect(db.menu.upsert).toHaveBeenCalledTimes(1);
    expect(first.actions).toEqual(['view', 'add', 'edit', 'delete']);
    expect(first.parentId).toBe(1n);
  });
});
