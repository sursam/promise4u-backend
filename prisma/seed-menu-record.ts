type MenuSeed = {
  name: string;
  link: string;
  icon?: string;
  actions?: string[];
  isActive: boolean;
  display: boolean;
  submenu?: unknown[];
};

// Slug is the permission identity. Names/links can change between seed versions.
// Preserve existing records (including custom actions and parent assignments).
export async function ensureSeedMenu(db: any, definition: MenuSeed, slug: string, parentId: bigint | null, order: number) {
  const existing = await db.menu.findUnique({ where: { slug } })
    || await db.menu.findUnique({ where: { name_link_unique: { name: definition.name, link: definition.link } } });
  if (existing) return existing;
  return db.menu.upsert({
    where: { slug },
    update: {},
    create: {
      parentId, name: definition.name, slug, link: definition.link,
      icon: definition.icon, isActive: definition.isActive, display: definition.display, order,
      actions: definition.actions ?? (definition.submenu?.length ? [] : definition.link === 'dashboard' ? ['view'] : ['view', 'add', 'edit', 'delete']),
    },
  });
}
