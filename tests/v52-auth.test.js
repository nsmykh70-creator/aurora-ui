'use strict';
const assert = require('node:assert/strict');
const { createDatabaseAdapter } = require('../server/database');
const { createServer } = require('../server/aurora-server');

(async () => {
  const migrations = new Set();
  const users = new Map();
  const sessions = new Map();
  const modelSchemas = new Map();
  const pool = {
    async query(sql, params = []) {
      if (/SELECT id FROM aurora_schema_migrations/.test(sql)) return { rows: [...migrations].map(id => ({ id })) };
      if (/INSERT INTO aurora_schema_migrations/.test(sql)) { migrations.add(params[0]); return { rows: [], rowCount: 1 }; }
      if (/INSERT INTO aurora_users/.test(sql)) {
        if ([...users.values()].some(u => u.email === params[1])) throw Object.assign(new Error('duplicate'), { code: '23505' });
        users.set(params[0], { id: params[0], email: params[1], name: params[2], role: params[3], password_salt: params[4], password_hash: params[5], created_at: params[6] });
        return { rows: [], rowCount: 1 };
      }
      if (/SELECT .* FROM aurora_users WHERE email/.test(sql)) return { rows: [...users.values()].filter(u => u.email === params[0]) };
      if (/SELECT .* FROM aurora_users WHERE id/.test(sql)) return { rows: users.has(params[0]) ? [users.get(params[0])] : [] };
      if (/UPDATE aurora_users SET role/.test(sql)) { const u = [...users.values()].find(x => x.email === params[1]); if (u) u.role = params[0]; return { rows: [], rowCount: u ? 1 : 0 }; }
      if (/INSERT INTO aurora_sessions/.test(sql)) { sessions.set(params[0], { token_hash: params[0], user_id: params[1], expires_at: params[2] }); return { rows: [], rowCount: 1 }; }
      if (/SELECT token_hash, user_id, expires_at FROM aurora_sessions/.test(sql)) {
        const s = sessions.get(params[0]); return { rows: s && new Date(s.expires_at) > new Date() ? [s] : [] };
      }
      if (/DELETE FROM aurora_sessions WHERE token_hash/.test(sql)) { const ok = sessions.delete(params[0]); return { rows: [], rowCount: ok ? 1 : 0 }; }
      if (/DELETE FROM aurora_sessions WHERE expires_at/.test(sql)) { for (const [k,v] of sessions) if (new Date(v.expires_at) <= new Date()) sessions.delete(k); return { rows: [], rowCount: 0 }; }
      if (/INSERT INTO aurora_model_schemas/.test(sql)) { modelSchemas.set(params[0], { name: params[0], definition: typeof params[1] === 'string' ? JSON.parse(params[1]) : params[1], created_at: new Date(), updated_at: new Date() }); return { rows: [], rowCount: 1 }; }
      if (/SELECT name, definition, created_at, updated_at FROM aurora_model_schemas ORDER BY/.test(sql)) return { rows: [...modelSchemas.values()] };
      if (/SELECT name, definition, created_at, updated_at FROM aurora_model_schemas WHERE name/.test(sql)) return { rows: modelSchemas.has(params[0]) ? [modelSchemas.get(params[0])] : [] };
      if (/DELETE FROM aurora_model_schemas/.test(sql)) { const ok = modelSchemas.delete(params[0]); return { rows: [], rowCount: ok ? 1 : 0 }; }
      if (/SELECT 1/.test(sql)) return { rows: [{ ok: 1 }] };
      return { rows: [], rowCount: 0 };
    },
    async connect() { return { query: this.query.bind(this), release() {} }; },
    async end() {}
  };
  const db = createDatabaseAdapter({ driver: 'postgres', pool });
  await db.ready;
  assert.ok(migrations.has('0002_auth'));
  assert.ok(await db.getUserByEmail('nobody@example.test') === null);
  console.log('✓ 5.2 auth migration creates persistent user and session schema');

  const api = createServer({ database: db, secureCookies: false });
  await api.aurora.ready;
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${api.address().port}`;
  let cookie = '';
  try {
    let response = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'person@example.test', password: 'a-very-long-password', name: 'Test Person' }) });
    assert.equal(response.status, 201);
    cookie = response.headers.get('set-cookie').split(';')[0];
    assert.equal(users.size, 1);
    assert.equal(sessions.size, 1);
    const storedToken = [...sessions.keys()][0];
    assert.notEqual(storedToken, decodeURIComponent(cookie.split('=')[1]));
    response = await fetch(base + '/api/auth/me', { headers: { cookie } });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).user.email, 'person@example.test');
    console.log('✓ registration writes SQL user and stores only a digest of the session token');

    const api2 = createServer({ database: db, secureCookies: false });
    await api2.aurora.ready;
    await new Promise(resolve => api2.listen(0, '127.0.0.1', resolve));
    try {
      response = await fetch(`http://127.0.0.1:${api2.address().port}/api/auth/me`, { headers: { cookie } });
      assert.equal(response.status, 200);
      console.log('✓ authenticated session survives server instance restart');
    } finally { await new Promise(resolve => api2.close(resolve)); }

    await api.aurora.seedAdmin('admin@example.test', 'a-very-secure-admin-password');
    let adminLogin = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'admin@example.test', password: 'a-very-secure-admin-password' }) });
    assert.equal(adminLogin.status, 200);
    const adminCookie = adminLogin.headers.get('set-cookie').split(';')[0];
    response = await fetch(base + '/api/models', { method: 'POST', headers: { cookie: adminCookie, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Product', collection: 'products', fields: [{ name: 'title', type: 'string', required: true }, { name: 'price', type: 'number' }], relations: [] }) });
    assert.equal(response.status, 201);
    assert.equal((await response.json()).item.fields.length, 3);
    assert.equal(modelSchemas.size, 1);
    response = await fetch(base + '/api/models', { headers: { cookie: adminCookie } });
    assert.equal((await response.json()).items[0].name, 'Product');
    response = await fetch(base + '/api/models/Bad%20Name', { method: 'PUT', headers: { cookie: adminCookie, 'content-type': 'application/json' }, body: JSON.stringify({ fields: [] }) });
    assert.equal(response.status, 404);
    response = await fetch(base + '/api/models', { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Forbidden', fields: [] }) });
    assert.equal(response.status, 403);
    console.log('✓ admin model registry validates definitions, persists schemas and blocks non-admin access');

    response = await fetch(base + '/api/auth/logout', { method: 'POST', headers: { cookie } });
    assert.equal(response.status, 200);
    assert.equal(sessions.size, 1);
    response = await fetch(base + '/api/auth/me', { headers: { cookie } });
    assert.equal(response.status, 401);
    await fetch(base + '/api/auth/logout', { method: 'POST', headers: { cookie: adminCookie } });
    assert.equal(sessions.size, 0);
    console.log('✓ logout deletes persistent session and revokes the cookie');
  } finally { await new Promise(resolve => api.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
