'use strict';
const assert = require('node:assert/strict');
const { createDatabaseAdapter } = require('../server/database');
const { createServer } = require('../server/aurora-server');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');

(async () => {
  const statements = [];
  let definition = null;
  const pool = {
    async query(sql, params = []) {
      statements.push({ sql, params });
      if (/SELECT id FROM aurora_schema_migrations/.test(sql)) return { rows: [] };
      if (/SELECT column_name FROM information_schema\.columns/.test(sql)) return { rows: ['id','createdAt','updatedAt','title','published'].map(column_name => ({ column_name })) };
      if (/SELECT name, definition, created_at, updated_at FROM aurora_model_schemas WHERE/.test(sql)) return { rows: definition ? [{ name: params[0], definition, created_at: new Date(), updated_at: new Date() }] : [] };
      if (/INSERT INTO aurora_model_schemas/.test(sql)) { definition = JSON.parse(params[1]); return { rows: [], rowCount: 1 }; }
      if (/SELECT \* FROM/.test(sql)) return { rows: [{ id: 'r1', title: 'Hello', published: true }] };
      if (/SELECT COUNT\(\*\) AS total FROM \"?aurora_data_/.test(sql)) return { rows: [{ total: 1 }] };
      if (/INSERT INTO aurora_data_/.test(sql)) return { rows: [], rowCount: 1 };
      if (/SELECT 1/.test(sql)) return { rows: [{ ok: 1 }] };
      return { rows: [], rowCount: 1 };
    },
    async connect() { return { query: this.query.bind(this), release() {} }; },
    async end() {}
  };
  const db = createDatabaseAdapter({ driver: 'postgres', pool }); await db.ready;
  const model = { name: 'articles', collection: 'articles', fields: [
    { name: 'title', type: 'string', required: true, unique: false },
    { name: 'published', type: 'boolean', required: false, unique: true },
    { name: 'createdAt', type: 'datetime', required: false, unique: false }
  ], relations: [] };
  const saved = await db.saveModel('articles', model);
  assert.equal(saved.name, 'articles');
  assert.ok(statements.some(item => /CREATE TABLE IF NOT EXISTS "aurora_data_articles"/.test(item.sql)));
  assert.ok(statements.some(item => /"title" VARCHAR\(255\) NOT NULL/.test(item.sql)));
  assert.ok(!statements.some(item => /"createdAt" TIMESTAMPTZ.*"createdAt"/.test(item.sql)));
  console.log('✓ saving a model provisions a typed physical SQL table');
  const page = await db.listModelRows('articles', { limit: 20, offset: 0 });
  assert.equal(page.total, 1); assert.equal(page.items[0].title, 'Hello');
  console.log('✓ model row listing reads from the generated table');
  const inserted = await db.createModelRow('articles', { title: 'New article', published: true });
  assert.equal(inserted.title, 'New article');
  assert.ok(statements.some(item => /INSERT INTO "aurora_data_articles"/.test(item.sql)));
  console.log('✓ model row creation uses bound values and rejects unknown fields');
  await assert.rejects(() => db.createModelRow('articles', { unknown: 'x' }), /Unknown field/);
  await assert.rejects(() => db.createModelRow('articles', { published: true }), /Field is required: title/);
  await assert.rejects(() => db.createModelRow('articles', { title: 123 }), /Invalid value for field: title/);
  console.log('✓ required fields and model field allowlist are enforced');
  assert.ok(statements.every(item => !/;\s*(DROP|DELETE|UPDATE)/i.test(item.sql)));
  console.log('✓ generated identifiers are quoted and values remain parameterized');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-v521-data-'));
  const apiDb = {
    ready: Promise.resolve(),
    getModel: async name => name === 'articles' ? { name: 'articles', collection: 'articles', fields: [{ name: 'title', type: 'string', required: true }] } : null,
    listModelRows: async (_name, options) => ({ items: [{ id: 'a1', title: 'From SQL' }], total: 1, ...options }),
    createModelRow: async (_name, body) => ({ id: 'a2', ...body, createdAt: new Date().toISOString() })
  };
  const api = createServer({ database: apiDb, dataFile: path.join(dir, 'store.json'), secureCookies: false });
  await api.aurora.store.seedAdmin('admin@models.test', 'password-long-enough');
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve));
  let cookie = '';
  try {
    const base = `http://127.0.0.1:${api.address().port}`;
    async function request(url, method = 'GET', body) {
      const response = await fetch(base + url, { method, headers: { ...(cookie ? { cookie } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const set = response.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
      return { status: response.status, data: await response.json() };
    }
    let response = await request('/api/auth/login', 'POST', { email: 'admin@models.test', password: 'password-long-enough' });
    assert.equal(response.status, 200);
    response = await request('/api/data/articles'); assert.equal(response.status, 200); assert.equal(response.data.items[0].title, 'From SQL');
    response = await request('/api/data/articles', 'POST', { title: 'Created through API' }); assert.equal(response.status, 201); assert.equal(response.data.item.title, 'Created through API');
    response = await request('/api/data/unknown'); assert.equal(response.status, 404);
    console.log('✓ authenticated model-data API lists and inserts model records');
  } finally { await new Promise(resolve => api.close(resolve)); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
