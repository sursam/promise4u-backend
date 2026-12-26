export const defaultActions = ['view', 'add', 'edit', 'delete'];

export function menuActions(menu: { slug: string; actions?: unknown }): string[] {
  if (Array.isArray(menu.actions)) return menu.actions.filter((action): action is string => typeof action === 'string');
  if (['dashboard', 'leads', 'tasks'].includes(menu.slug)) return ['view'];
  if (menu.slug === 'reports') return ['view', 'export'];
  return defaultActions;
}

export const menuSubject = (slug: string) => slug === 'client-projects' ? 'projects' : slug === 'pages' ? 'page-management' : slug;

export const canonicalPermissionKey = (key: string) => {
  const [action, subject] = key.split(':');
  return action && subject ? `${action}:${menuSubject(subject)}` : key;
};
