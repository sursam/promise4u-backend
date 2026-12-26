const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// Execute the real seed code with an in-memory database, never production.
function load(name, db) {
  const filename = path.resolve(__dirname, '../prisma', name + '.ts');
  const module = { exports: {} };
  const mockRequire = (id) => {
    if (id.endsWith('prisma.service')) return { PrismaService: class { constructor() { return db; } } };
    return id.startsWith('.') ? load(id, db) : require(id);
  };
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { require: mockRequire, module, exports: module.exports, console: { log() {} } }, { filename });
  return module.exports;
}

function database() {
  const tables = {}, db = {};
  let id = 1;
  const matches = (row, where) => Object.entries(where).every(([key, value]) => {
    if (key === 'OR') return value.some((clause) => matches(row, clause));
    if (value && typeof value === 'object') return matches(row, value);
    return row[key] === value;
  });
  for (const name of ['menu', 'setting', 'page', 'customFieldGroup', 'customField', 'customFieldPage', 'pageCustomFieldValue', 'service', 'fleetCapability', 'location', 'testimonial', 'frontendMenu']) {
    const rows = tables[name] = [];
    db[name] = {
      async findFirst({ where }) { return rows.find((row) => matches(row, where)) ?? null; },
      async findUnique(args) { return this.findFirst(args); },
      async create({ data }) { const row = { id: id++, ...structuredClone(data) }; rows.push(row); return row; },
      async upsert({ where, update, create }) {
        const row = await this.findUnique({ where });
        if (!row) return this.create({ data: create });
        Object.assign(row, structuredClone(update)); return row;
      },
      async update({ where, data }) {
        const row = await this.findUnique({ where });
        assert.ok(row); Object.assign(row, structuredClone(data)); return row;
      },
    };
  }
  return { db, tables };
}

test('homepage repeat seed preserves edited content, empty values, drafts and soft deletions', async () => {
  const { db, tables } = database();
  await db.menu.create({ data: { link: 'settings' } });
  const { seedHomePageCMS } = load('seed-homepage', db);
  await seedHomePageCMS(db);
  assert.ok(tables.pageCustomFieldValue.length > 0);
  assert.equal(tables.service.length, 3);
  Object.assign(tables.page[0], { title: 'Production home', status: 'draft' });
  tables.setting[0].value = [];
  tables.pageCustomFieldValue[0].value = '';
  tables.pageCustomFieldValue[1].value = 'Customer edited copy';
  tables.customFieldGroup[0].deletedAt = '2026-11-04';
  Object.assign(tables.service[0], { description: 'Customer copy', deletedAt: '2026-11-04' });
  Object.assign(tables.testimonial[0], { shortDescription: 'Real feedback', deletedAt: '2026-11-04' });
  const snapshot = structuredClone(tables);
  await seedHomePageCMS(db);
  assert.deepEqual(tables, snapshot);
});

test('frontend menus preserve customized links and status even when default pages are missing', async () => {
  const { db, tables } = database();
  const { seedFrontendMenus, defaultFrontendMenus } = load('frontend-menu-seed', db);
  for (const definition of defaultFrontendMenus) await db.page.create({ data: { slug: definition.pageSlug } });
  await seedFrontendMenus(db);
  assert.equal(tables.frontendMenu.length, defaultFrontendMenus.length);
  Object.assign(tables.frontendMenu[0], { title: 'Custom', status: 'inactive', sortOrder: 99, url: '/custom' });
  const snapshot = structuredClone(tables.frontendMenu);
  tables.page.length = 0;
  await seedFrontendMenus(db);
  assert.deepEqual(tables.frontendMenu, snapshot);
});
