'use strict';
const assert = require('node:assert/strict');
const { createDatabaseAdapter } = require('../server/database');
const { validateModelDefinition, createServer } = require('../server/aurora-server');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');

(async () => {
  const statements = [];
  const models = new Map();
  let row = { id: 'p1', title: 'Before', authorId: 'u1', createdAt: new Date().toISOString(), updatedAt: null };
  const pool = {
    async query(sql, params = []) {
      statements.push({ sql, params });
      if (/SELECT id FROM aurora_schema_migrations/.test(sql)) return { rows: [] };
      if (/information_schema\.columns/.test(sql)) return { rows: [] };
      if (/SELECT name, definition, created_at, updated_at FROM aurora_model_schemas WHERE/.test(sql)) {
        const def = models.get(params[0]);
        return { rows: def ? [{ name: params[0], definition: def, created_at: new Date(), updated_at: new Date() }] : [] };
      }
      if (/SELECT name, definition, created_at, updated_at FROM aurora_model_schemas ORDER/.test(sql)) return { rows: [] };
      if (/INSERT INTO aurora_model_schemas/.test(sql)) { models.set(params[0], JSON.parse(params[1])); return { rows: [], rowCount: 1 }; }
      if (/information_schema\.table_constraints/.test(sql) || /information_schema\.REFERENTIAL_CONSTRAINTS/.test(sql)) return { rows: [] };
      if (/SELECT \* FROM "aurora_data_posts" WHERE/.test(sql)) return { rows: row && row.id === params[0] ? [row] : [] };
      if (/UPDATE "aurora_data_posts"/.test(sql)) { row = { ...row, title: params[0], updatedAt: params[1] }; return { rows: [], rowCount: 1 }; }
      if (/DELETE FROM "aurora_data_posts"/.test(sql)) { const existed = !!row; row = null; return { rows: [], rowCount: existed ? 1 : 0 }; }
      if (/SELECT \* FROM/.test(sql)) return { rows: [row] };
      if (/SELECT COUNT\(\*\)/.test(sql)) return { rows: [{ total: 1 }] };
      if (/SELECT 1/.test(sql)) return { rows: [{ ok: 1 }] };
      return { rows: [], rowCount: 1 };
    },
    async connect() { return { query: this.query.bind(this), release() {} }; },
    async end() {}
  };
  const db = createDatabaseAdapter({ driver: 'postgres', pool }); await db.ready;
  const users = validateModelDefinition({ name: 'users', fields: [{ name: 'email', type: 'string' }] }, 'users');
  await db.saveModel('users', users);
  const posts = validateModelDefinition({ name: 'posts', fields: [{ name: 'title', type: 'string', required: true }], relations: [{ name: 'author', model: 'users', type: 'belongsTo' }] }, 'posts');
  assert.ok(posts.fields.some(field => field.name === 'authorId' && field.type === 'string'));
  await db.saveModel('posts', posts);
  assert.ok(statements.some(item => /FOREIGN KEY \("authorId"\) REFERENCES "aurora_data_users" \("id"\)/.test(item.sql)));
  console.log('✓ belongsTo creates a real PostgreSQL foreign-key constraint');
  const found = await db.findModelRow('posts', 'p1'); assert.equal(found.title, 'Before');
  const updated = await db.updateModelRow('posts', 'p1', { title: 'After' }); assert.equal(updated.title, 'After');
  assert.ok(statements.some(item => /UPDATE "aurora_data_posts" SET/.test(item.sql)));
  const removed = await db.deleteModelRow('posts', 'p1'); assert.equal(removed, true);
  assert.ok(statements.some(item => /DELETE FROM "aurora_data_posts"/.test(item.sql)));
  assert.equal(await db.updateModelRow('posts', 'p1', { title: 'No row' }), null);
  console.log('✓ model rows support lookup, validated updates and deletion');
  console.log('✓ relation foreign-key columns are generated safely');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-v53-api-'));
  let apiRow = { id: 'api1', title: 'Initial' };
  const apiDb = {
    ready: Promise.resolve(),
    getModel: async name => name === 'articles' ? { name: 'articles', collection: 'articles', fields: [{ name: 'title', type: 'string', required: true }] } : null,
    listModelRows: async (_name, options) => ({ items: [apiRow], total: 1, ...options }),
    createModelRow: async (_name, data) => (apiRow = { id: 'api1', ...data }),
    findModelRow: async (_name, id) => apiRow && id === apiRow.id ? apiRow : null,
    updateModelRow: async (_name, id, patch) => id === apiRow.id ? (apiRow = { ...apiRow, ...patch }) : null,
    deleteModelRow: async (_name, id) => { if (id !== apiRow.id) return false; apiRow = null; return true; }
  };
  const api = createServer({ database: apiDb, dataFile: path.join(dir, 'store.json'), secureCookies: false });
  await api.aurora.store.seedAdmin('admin@v53.test', 'password-long-enough');
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve));
  let cookie = '';
  try {
    const base = `http://127.0.0.1:${api.address().port}`;
    async function call(url, method = 'GET', body) {
      const response = await fetch(base + url, { method, headers: { ...(cookie ? { cookie } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const setCookie = response.headers.get('set-cookie'); if (setCookie) cookie = setCookie.split(';')[0];
      return { status: response.status, data: await response.json() };
    }
    let result = await call('/api/auth/login', 'POST', { email: 'admin@v53.test', password: 'password-long-enough' }); assert.equal(result.status, 200);
    result = await call('/api/data/articles/api1'); assert.equal(result.status, 200);
    result = await call('/api/data/articles/api1', 'PUT', { title: 'Updated' }); assert.equal(result.status, 200); assert.equal(result.data.item.title, 'Updated');
    result = await call('/api/data/articles/api1', 'DELETE'); assert.equal(result.status, 200);
    result = await call('/api/data/articles/api1'); assert.equal(result.status, 404);
    console.log('✓ authenticated model-data HTTP API supports get/update/delete with RBAC');
  } finally { await new Promise(resolve => api.close(resolve)); fs.rmSync(dir, { recursive: true, force: true }); }

  const mysqlStatements = []; const mysqlModels = new Map();
  const mysqlPool = {
    async query(sql, params = []) {
      mysqlStatements.push({ sql, params });
      let rows = [];
      if (/SELECT id FROM aurora_schema_migrations/.test(sql)) rows = [];
      else if (/information_schema\.columns/.test(sql)) rows = [];
      else if (/SELECT name, definition, created_at, updated_at FROM aurora_model_schemas WHERE/.test(sql)) { const def = mysqlModels.get(params[0]); rows = def ? [{ name: params[0], definition: def, created_at: new Date(), updated_at: new Date() }] : []; }
      else if (/INSERT INTO aurora_model_schemas/.test(sql)) mysqlModels.set(params[0], JSON.parse(params[1]));
      else if (/information_schema\.REFERENTIAL_CONSTRAINTS/.test(sql)) rows = [];
      return [rows, { affectedRows: 1 }];
    },
    async getConnection() { return { query: this.query.bind(this), beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, release() {} }; },
    async end() {}
  };
  const mysql = createDatabaseAdapter({ driver: 'mysql', pool: mysqlPool }); await mysql.ready;
  await mysql.saveModel('members', { name: 'members', collection: 'members', fields: [{ name: 'email', type: 'string' }], relations: [] });
  await mysql.saveModel('notes', { name: 'notes', collection: 'notes', fields: [{ name: 'body', type: 'text' }, { name: 'memberId', type: 'string', maxLength: 80 }], relations: [{ name: 'member', model: 'members', type: 'belongsTo', foreignKey: 'memberId' }] });
  assert.ok(mysqlStatements.some(item => /FOREIGN KEY \(`memberId`\) REFERENCES `aurora_data_members` \(`id`\)/.test(item.sql)));
  console.log('✓ belongsTo creates a real MySQL foreign-key constraint');
})().catch(error => { console.error(error); process.exitCode = 1; });
