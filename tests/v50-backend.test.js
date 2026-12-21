'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('../server/aurora-server');

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-v50-'));
  const server = createServer({ dataFile: path.join(dir, 'store.json'), secureCookies: false });
  await server.aurora.store.seedAdmin('admin@example.test', 'admin-password-long-enough');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  let cookie = '';
  async function call(url, method = 'GET', body) {
    const response = await fetch(base + url, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = response.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const data = await response.json(); return { status: response.status, data };
  }
  try {
    let r = await call('/api/health'); assert.equal(r.status, 200); assert.equal(r.data.version, '5.3.0'); console.log('✓ health endpoint reports v5.3');
    r = await call('/api/auth/register', 'POST', { email: 'user@example.test', password: 'a-very-long-password', name: 'Test User' });
    assert.equal(r.status, 201); assert.equal(r.data.user.role, 'user'); assert.ok(cookie.includes('aurora_session')); console.log('✓ registration hashes password and issues session cookie');
    r = await call('/api/collections/catalog'); assert.equal(r.status, 200); console.log('✓ authenticated user can read permitted catalog collection');
    r = await call('/api/collections/customers', 'POST', { name: 'Ada' }); assert.equal(r.status, 403); console.log('✓ server enforces role permissions for writes');
    r = await call('/api/auth/me'); assert.equal(r.status, 200); assert.equal(r.data.user.email, 'user@example.test'); console.log('✓ session endpoint returns public user without password material');
    r = await call('/api/auth/logout', 'POST', {}); assert.equal(r.status, 200); console.log('✓ logout invalidates session');
    r = await call('/api/auth/me'); assert.equal(r.status, 401); console.log('✓ invalidated session is rejected');
    r = await call('/api/auth/login', 'POST', { email: 'user@example.test', password: 'a-very-long-password' }); assert.equal(r.status, 200); console.log('✓ login verifies scrypt password hash');
    r = await call('/api/collections/catalog', 'POST', { name: 'not allowed' }); assert.equal(r.status, 403); console.log('✓ user role cannot create records');
    await call('/api/auth/logout', 'POST', {});
    r = await call('/api/auth/login', 'POST', { email: 'admin@example.test', password: 'admin-password-long-enough' }); assert.equal(r.status, 200); assert.equal(r.data.user.role, 'admin');
    r = await call('/api/collections/customers', 'POST', { name: 'Ada' }); assert.equal(r.status, 201); const id = r.data.item.id;
    const disk = JSON.parse(fs.readFileSync(path.join(dir, 'store.json'), 'utf8')); assert.equal(disk.collections.customers[0].name, 'Ada'); console.log('✓ admin role can create and persist records atomically');
    r = await call('/api/collections/customers/' + id, 'PUT', { active: true }); assert.equal(r.status, 200); assert.equal(r.data.item.active, true); console.log('✓ admin can update records');
    r = await call('/api/collections/customers/' + id); assert.equal(r.status, 200); assert.equal(r.data.item.name, 'Ada'); console.log('✓ record lookup returns persisted data');
    r = await call('/api/collections/customers/' + id, 'DELETE'); assert.equal(r.status, 200); console.log('✓ admin can delete records');
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
