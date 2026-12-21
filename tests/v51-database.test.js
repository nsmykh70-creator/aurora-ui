'use strict';
const assert = require('node:assert/strict');
const { createDatabaseAdapter, MIGRATIONS } = require('../server/database');
const { createServer } = require('../server/aurora-server');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');

(async () => {
  const statements = [];
  const records = new Map();
  const migrations = new Set();
  const fake = {
    async query(sql, params = []) {
      statements.push({ sql, params });
      if (/SELECT id FROM aurora_schema_migrations/.test(sql)) return { rows: [...migrations].map(id => ({ id })) };
      if (/INSERT INTO aurora_schema_migrations/.test(sql)) { migrations.add(params[0]); return { rows: [], rowCount: 1 }; }
      if (/INSERT INTO aurora_records/.test(sql)) {
        const record = JSON.parse(params[2]); const key = `${params[0]}:${params[1]}`;
        if (records.has(key)) throw Object.assign(new Error('duplicate'), { code: '23505' });
        records.set(key, record); return { rows: [], rowCount: 1 };
      }
      if (/SELECT data FROM aurora_records/.test(sql) && /LIMIT/.test(sql)) return { rows: [...records.entries()].filter(([k]) => k.startsWith(params[0] + ':')).map(([, data]) => ({ data })).slice(params[2], params[2] + params[1]) };
      if (/SELECT data FROM aurora_records/.test(sql)) {
        const record = records.get(`${params[0]}:${params[1]}`);
        return { rows: record ? [{ data: record }] : [] };
      }
      if (/UPDATE aurora_records/.test(sql)) { records.set(`${params[0]}:${params[1]}`, JSON.parse(params[2])); return { rows: [], rowCount: 1 }; }
      if (/DELETE FROM aurora_records/.test(sql)) { const ok = records.delete(`${params[0]}:${params[1]}`); return { rows: [], rowCount: ok ? 1 : 0 }; }
      if (/SELECT COUNT\(\*\)/.test(sql)) return { rows: [{ total: [...records.keys()].filter(k => k.startsWith(params[0] + ':')).length }] };
      if (/SELECT 1/.test(sql)) return { rows: [{ ok: 1 }] };
      return { rows: [], rowCount: 0 };
    },
    async connect() { return { query: this.query.bind(this), release() {} }; },
    async end() {}
  };
  const db = createDatabaseAdapter({ driver: 'postgres', pool: fake });
  await db.ready;
  assert.equal(migrations.size, MIGRATIONS.length); console.log('✓ SQL migration runner records applied migration IDs');
  const created = await db.create('customers', { id: 'c-1', name: 'Ada' });
  assert.equal(created.id, 'c-1'); console.log('✓ PostgreSQL adapter inserts JSON records with parameterized values');
  const found = await db.find('customers', 'c-1');
  assert.equal(found.name, 'Ada'); console.log('✓ adapter reads records by collection and ID');
  const updated = await db.update('customers', 'c-1', { active: true });
  assert.equal(updated.active, true); console.log('✓ adapter updates records inside a transaction');
  const page = await db.list('customers', { limit: 10, offset: 0 });
  assert.equal(page.total, 1); console.log('✓ adapter returns paginated records and total count');
  assert.equal(await db.remove('customers', 'c-1'), true); console.log('✓ adapter deletes records and reports affected rows');
  assert.ok(statements.every(s => typeof s.sql === 'string')); assert.ok(statements.some(s => s.sql.includes('$1')));
  console.log('✓ SQL values use PostgreSQL parameter placeholders');
  const mysqlStatements = [];
  const mysqlPool = {
    async execute(sql, params = []) { mysqlStatements.push({ sql, params }); if (/SELECT id FROM aurora_schema_migrations/.test(sql)) return [[], []]; if (/SELECT 1/.test(sql)) return [[{ ok: 1 }], []]; return [{ affectedRows: 1 }, []]; },
    async getConnection() { return { execute: this.execute.bind(this), async beginTransaction(){}, async commit(){}, async rollback(){}, release(){} }; },
    async end(){}
  };
  const mysqlDb = createDatabaseAdapter({ driver: 'mysql', pool: mysqlPool }); await mysqlDb.ready;
  assert.ok(mysqlStatements.some(s => s.sql.includes('?')));
  assert.ok(mysqlStatements.some(s => s.sql.includes('ENGINE=InnoDB')));
  console.log('✓ MySQL adapter uses mysql placeholders and InnoDB migrations');
  const httpStore = new Map();
  const injected = {
    ready: Promise.resolve(), health: async () => ({ ok: true, driver: 'test-sql' }),
    list: async (name, { limit, offset }) => { const rows = [...httpStore.values()].filter(x => x.collection === name).map(x => x.item); return { items: rows.slice(offset, offset + limit), total: rows.length, limit, offset }; },
    find: async (name, id) => httpStore.get(name + ':' + id)?.item || null,
    create: async (name, item) => { const value = { ...item, createdAt: new Date().toISOString() }; httpStore.set(name + ':' + value.id, { collection: name, item: value }); return value; },
    update: async (name, id, patch) => { const old = httpStore.get(name + ':' + id); if (!old) return null; const item = { ...old.item, ...patch, id, createdAt: old.item.createdAt, updatedAt: new Date().toISOString() }; httpStore.set(name + ':' + id, { collection: name, item }); return item; },
    remove: async (name, id) => httpStore.delete(name + ':' + id)
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-v51-http-'));
  const api = createServer({ database: injected, dataFile: path.join(dir, 'users.json'), secureCookies: false });
  await api.aurora.store.seedAdmin('admin@sql.test', 'password-long-enough');
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve));
  let cookie = '';
  try {
    const base = `http://127.0.0.1:${api.address().port}`;
    async function req(url, method = 'GET', body) { const response = await fetch(base + url, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }); const set = response.headers.get('set-cookie'); if (set) cookie = set.split(';')[0]; return { status: response.status, data: await response.json() }; }
    let response = await req('/api/auth/login', 'POST', { email: 'admin@sql.test', password: 'password-long-enough' }); assert.equal(response.status, 200);
    response = await req('/api/collections/orders', 'POST', { id: 'o-1', total: 25 }); assert.equal(response.status, 201);
    response = await req('/api/collections/orders'); assert.equal(response.data.total, 1);
    response = await req('/api/collections/orders/o-1', 'PUT', { status: 'paid' }); assert.equal(response.data.item.status, 'paid');
    response = await req('/api/health'); assert.equal(response.data.database.driver, 'test-sql');
    console.log('✓ HTTP collection CRUD is routed through configured SQL adapter');
  } finally { await new Promise(resolve => api.close(resolve)); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
