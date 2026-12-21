'use strict';

/*
 * Aurora UI 5.0 reference backend.
 * Node.js 18+, built-in modules only. Same-origin deployment is the secure default.
 * This is a starter service; review operational, legal and threat-model requirements
 * before exposing it to the public internet.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const { createConfiguredDatabase } = require('./database');

const COOKIE = 'aurora_session';
const SESSION_TTL = 12 * 60 * 60 * 1000;
const MAX_BODY = 64 * 1024;
const NAME_RE = /^[A-Za-z0-9_-]{1,40}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const tokenDigest = token => crypto.createHash('sha256').update(String(token)).digest('hex');

function json(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'x-frame-options': 'DENY',
    'cross-origin-resource-policy': 'same-origin',
    ...headers
  });
  res.end(body);
}
function cookieOptions(secure) {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;
}
function parseCookies(header = '') {
  const out = Object.create(null);
  header.split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) { try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch (_) {} }
  });
  return out;
}
function safeObject(value, depth = 0) {
  if (depth > 8) throw Object.assign(new Error('Maximum JSON depth is 8.'), { status: 400 });
  if (value === null || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return value.slice(0, 5000);
  if (Array.isArray(value)) {
    if (value.length > 500) throw Object.assign(new Error('Array limit is 500 items.'), { status: 400 });
    return value.map(v => safeObject(v, depth + 1));
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length > 100) throw Object.assign(new Error('Object limit is 100 fields.'), { status: 400 });
    const out = Object.create(null);
    for (const key of keys) {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) continue;
      out[key.slice(0, 80)] = safeObject(value[key], depth + 1);
    }
    return out;
  }
  throw Object.assign(new Error('Unsupported JSON value.'), { status: 400 });
}
function validateModelDefinition(input, name) {
  const modelName = String(name || input.name || '').trim();
  if (!NAME_RE.test(modelName)) throw Object.assign(new Error('Model name must use 1–40 letters, numbers, underscores or hyphens.'), { status: 400 });
  const collection = String(input.collection || modelName).trim();
  if (!NAME_RE.test(collection)) throw Object.assign(new Error('Invalid collection name.'), { status: 400 });
  if (!Array.isArray(input.fields) || input.fields.length > 50) throw Object.assign(new Error('A model must define up to 50 fields.'), { status: 400 });
  const fieldNames = new Set();
  const allowedTypes = ['string', 'text', 'integer', 'number', 'boolean', 'date', 'datetime', 'json'];
  const fields = input.fields.map(field => {
    if (!field || typeof field !== 'object' || Array.isArray(field)) throw Object.assign(new Error('Invalid model field.'), { status: 400 });
    const fieldName = String(field.name || '').trim();
    if (!NAME_RE.test(fieldName) || fieldName === 'id' || fieldNames.has(fieldName)) throw Object.assign(new Error('Field names must be unique valid identifiers and cannot be id.'), { status: 400 });
    fieldNames.add(fieldName);
    const type = allowedTypes.includes(field.type) ? field.type : null;
    if (!type) throw Object.assign(new Error('Unsupported field type for ' + fieldName + '.'), { status: 400 });
    const maxLength = field.maxLength === undefined ? undefined : Math.max(1, Math.min(255, Number(field.maxLength) || 255));
    return { name: fieldName, label: String(field.label || fieldName).slice(0, 80), type, required: !!field.required, unique: !!field.unique, ...(maxLength ? { maxLength } : {}) };
  });
  if (!fields.some(field => field.name === 'createdAt')) fields.push({ name: 'createdAt', label: 'Created at', type: 'datetime', required: false, unique: false });
  const relations = Array.isArray(input.relations) ? input.relations.slice(0, 50).map(rel => {
    if (!rel || typeof rel !== 'object' || !NAME_RE.test(String(rel.name || '')) || !NAME_RE.test(String(rel.model || '')) || !['belongsTo', 'hasOne', 'hasMany'].includes(rel.type)) throw Object.assign(new Error('Invalid model relation.'), { status: 400 });
    const foreignKey = String(rel.foreignKey || (rel.type === 'belongsTo' ? rel.name + 'Id' : modelName + 'Id'));
    if (!NAME_RE.test(foreignKey)) throw Object.assign(new Error('Invalid relation foreign key.'), { status: 400 });
    return { name: rel.name, model: rel.model, type: rel.type, foreignKey };
  }) : [];
  for (const rel of relations.filter(item => item.type === 'belongsTo')) {
    if (['id', 'createdAt', 'updatedAt'].includes(rel.foreignKey)) throw Object.assign(new Error('Relation foreign key cannot use a reserved field name.'), { status: 400 });
    const existingField = fields.find(field => field.name === rel.foreignKey);
    if (!existingField) {
      fields.push({ name: rel.foreignKey, label: rel.name + ' ID', type: 'string', required: false, unique: false, maxLength: 80 });
      fieldNames.add(rel.foreignKey);
    } else {
      if (existingField.type !== 'string') throw Object.assign(new Error('Relation foreign key field must use string type.'), { status: 400 });
      existingField.maxLength = 80;
    }
  }
  return { name: modelName, collection, fields, relations };
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw Object.assign(new Error('Request body exceeds 64 KB.'), { status: 413 });
    chunks.push(chunk);
  }
  if (!size) return Object.create(null);
  try { return safeObject(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
  catch (error) { if (error.status) throw error; throw Object.assign(new Error('Invalid JSON body.'), { status: 400 }); }
}
function createStore(filePath) {
  let state = { users: [], collections: Object.create(null), models: Object.create(null) };
  let writeQueue = Promise.resolve();
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (parsed && Array.isArray(parsed.users) && parsed.collections && typeof parsed.collections === 'object') state = { ...parsed, models: parsed.models && typeof parsed.models === 'object' ? parsed.models : Object.create(null) };
  } catch (_) { /* first run */ }
  function persist() {
    writeQueue = writeQueue.then(async () => {
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true, mode: 0o700 });
      const temp = `${filePath}.${process.pid}.tmp`;
      await fs.promises.writeFile(temp, JSON.stringify(state), { mode: 0o600 });
      await fs.promises.rename(temp, filePath);
      try { await fs.promises.chmod(filePath, 0o600); } catch (_) {}
    });
    return writeQueue;
  }
  return {
    get state() { return state; },
    async save() { await persist(); },
    async seedAdmin(email, password) {
      if (!email || !password) return;
      const existing = state.users.find(u => u.email === email.toLowerCase());
      if (existing) { if (existing.role !== 'admin') { existing.role = 'admin'; await persist(); } return; }
      if (password.length < 12) throw new Error('AURORA_ADMIN_PASSWORD must contain at least 12 characters.');
      const salt = crypto.randomBytes(16);
      const hash = await scrypt(password, salt, 64);
      state.users.push({ id: crypto.randomUUID(), email: email.toLowerCase(), name: 'Administrator', role: 'admin', salt: salt.toString('hex'), hash: hash.toString('hex'), createdAt: new Date().toISOString() });
      await persist();
    }
  };
}
function defaultRules() {
  return {
    admin: { '*': ['read', 'create', 'update', 'delete'] },
    manager: { '*': ['read', 'create', 'update'], audit: ['read'] },
    user: { profiles: ['read'], catalog: ['read'] }
  };
}
function createServer(options = {}) {
  const secure = options.secureCookies !== undefined ? options.secureCookies : process.env.NODE_ENV === 'production';
  const trustProxy = options.trustProxy === true;
  const dataFile = options.dataFile || process.env.AURORA_DATA_FILE || path.join(process.cwd(), '.aurora-data', 'store.json');
  const store = createStore(dataFile);
  const databasePromise = options.database ? Promise.resolve(options.database) : createConfiguredDatabase(options.env || process.env);
  const sessions = new Map();
  const rates = new Map();
  let rules = defaultRules();
  try {
    const custom = options.roleRules || (process.env.AURORA_ROLE_RULES ? JSON.parse(process.env.AURORA_ROLE_RULES) : null);
    if (custom && typeof custom === 'object' && !Array.isArray(custom)) rules = custom;
  } catch (_) { throw new Error('AURORA_ROLE_RULES must be valid JSON.'); }
  const sessionCookie = token => `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL / 1000)}${secure ? '; Secure' : ''}`;
  function rateLimit(req, key, max = 12, windowMs = 15 * 60 * 1000) {
    const forwarded = trustProxy ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() : '';
    const ip = forwarded || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const id = `${ip}:${key}`;
    const old = rates.get(id);
    if (!old || old.until < now) { rates.set(id, { count: 1, until: now + windowMs }); return true; }
    old.count += 1;
    return old.count <= max;
  }
  async function getSession(req) {
    const token = parseCookies(req.headers.cookie || '')[COOKIE];
    if (!token) return null;
    const database = await databasePromise;
    if (database && typeof database.getSession === 'function') {
      await database.ready;
      const session = await database.getSession(tokenDigest(token));
      if (!session) return null;
      const user = await database.getUserById(session.userId);
      if (!user) { await database.deleteSession(tokenDigest(token)); return null; }
      return { token, session, user };
    }
    const session = sessions.get(token);
    if (!session) return null;
    if (session.expiresAt < Date.now()) { sessions.delete(token); return null; }
    const user = store.state.users.find(u => u.id === session.userId);
    if (!user) { sessions.delete(token); return null; }
    return { token, session, user };
  }
  async function createAuthSession(token, user) {
    const expiresAt = Date.now() + SESSION_TTL;
    const database = await databasePromise;
    if (database && typeof database.createSession === 'function') await database.createSession(tokenDigest(token), user.id, expiresAt);
    else sessions.set(token, { userId: user.id, expiresAt });
  }
  async function removeAuthSession(token) {
    if (!token) return;
    const database = await databasePromise;
    if (database && typeof database.deleteSession === 'function') await database.deleteSession(tokenDigest(token));
    else sessions.delete(token);
  }
  async function findUserByEmail(email) {
    const database = await databasePromise;
    if (database && typeof database.getUserByEmail === 'function') return database.getUserByEmail(email);
    return store.state.users.find(user => user.email === email) || null;
  }
  async function persistUser(user) {
    const database = await databasePromise;
    if (database && typeof database.createUser === 'function') return database.createUser(user);
    store.state.users.push(user); await store.save(); return user;
  }
  async function seedAdmin(email, password) {
    if (!email || !password) return;
    const normalized = String(email).toLowerCase();
    const database = await databasePromise;
    if (database && typeof database.getUserByEmail === 'function') {
      const existing = await database.getUserByEmail(normalized);
      if (existing) { if (existing.role !== 'admin') await database.promoteUser(normalized); return; }
      if (String(password).length < 12) throw new Error('AURORA_ADMIN_PASSWORD must contain at least 12 characters.');
      const salt = crypto.randomBytes(16); const hash = await scrypt(String(password), salt, 64);
      await database.createUser({ id: crypto.randomUUID(), email: normalized, name: 'Administrator', role: 'admin', salt: salt.toString('hex'), hash: hash.toString('hex'), createdAt: new Date().toISOString() });
      return;
    }
    return store.seedAdmin(normalized, String(password));
  }
  async function migrateLegacyUsers() {
    const database = await databasePromise;
    if (!database || typeof database.createUser !== 'function') return;
    for (const user of store.state.users) {
      if (await database.getUserByEmail(user.email)) continue;
      try { await database.createUser(user); }
      catch (error) { if (error.code !== '23505' && error.code !== 'ER_DUP_ENTRY') throw error; }
    }
  }
  function allowed(user, action, resource) {
    const role = rules[user.role] || {};
    const permissions = role[resource] || role['*'] || [];
    return Array.isArray(permissions) && (permissions.includes(action) || permissions.includes('*'));
  }
  function originAllowed(req) {
    const origin = req.headers.origin;
    if (origin) {
      try {
        const parsed = new URL(origin);
        const forwardedProto = trustProxy ? String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() : '';
        const expectedProtocol = req.socket.encrypted || forwardedProto === 'https' ? 'https:' : 'http:';
        if (parsed.host !== req.headers.host || parsed.protocol !== expectedProtocol) return false;
      } catch (_) { return false; }
    }
    if (req.headers['sec-fetch-site'] === 'cross-site') return false;
    return true;
  }
  async function handler(req, res) {
    const now = Date.now();
    if (sessions.size > 2000) for (const [key, value] of sessions) if (value.expiresAt < now) sessions.delete(key);
    if (rates.size > 5000) for (const [key, value] of rates) if (value.until < now) rates.delete(key);
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname.replace(/\/$/, '') || '/';
    const method = req.method || 'GET';
    if (method === 'OPTIONS') return json(res, 405, { error: 'Method not allowed.' }, { allow: 'GET, POST, PUT, DELETE' });
    if (!['GET', 'POST', 'PUT', 'DELETE'].includes(method)) return json(res, 405, { error: 'Method not allowed.' }, { allow: 'GET, POST, PUT, DELETE' });
    if (method !== 'GET' && !originAllowed(req)) return json(res, 403, { error: 'Cross-origin request rejected.' });

    try {
      if (pathname === '/api/health' && method === 'GET') {
        const database = await databasePromise;
        if (database) { await database.ready; const dbHealth = await database.health(); return json(res, 200, { ok: true, version: '5.3.0', database: dbHealth, auth: { storage: typeof database.getUserByEmail === 'function' ? 'sql' : 'json-file', sessions: typeof database.getSession === 'function' ? 'persistent' : 'memory' } }); }
        return json(res, 200, { ok: true, version: '5.3.0', database: { driver: 'json-file', persistent: true }, auth: { storage: 'json-file', sessions: 'memory' } });
      }
      if (pathname === '/api/auth/register' && method === 'POST') {
        if (!rateLimit(req, 'register', 5)) return json(res, 429, { error: 'Too many registration attempts.' });
        const body = await readBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const name = String(body.name || '').trim().slice(0, 80);
        if (!EMAIL_RE.test(email) || email.length > 254) return json(res, 400, { error: 'A valid email is required.' });
        if (password.length < 12 || password.length > 256) return json(res, 400, { error: 'Password must be 12–256 characters.' });
        if (await findUserByEmail(email)) return json(res, 409, { error: 'Account already exists.' });
        const salt = crypto.randomBytes(16);
        const hash = await scrypt(password, salt, 64);
        const user = { id: crypto.randomUUID(), email, name, role: 'user', salt: salt.toString('hex'), hash: hash.toString('hex'), createdAt: new Date().toISOString() };
        try { await persistUser(user); }
        catch (error) { if (error.code === '23505' || error.code === 'ER_DUP_ENTRY') return json(res, 409, { error: 'Account already exists.' }); throw error; }
        const token = crypto.randomBytes(32).toString('base64url');
        await createAuthSession(token, user);
        return json(res, 201, { user: publicUser(user) }, { 'set-cookie': sessionCookie(token) });
      }
      if (pathname === '/api/auth/login' && method === 'POST') {
        if (!rateLimit(req, 'login', 10)) return json(res, 429, { error: 'Too many login attempts.' });
        const body = await readBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const user = await findUserByEmail(email);
        // Perform a comparable-cost hash even when the account does not exist.
        const salt = user ? Buffer.from(user.salt, 'hex') : Buffer.alloc(16);
        const expected = user ? Buffer.from(user.hash, 'hex') : Buffer.alloc(64);
        const actual = await scrypt(String(body.password || ''), salt, 64);
        if (!user || actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return json(res, 401, { error: 'Invalid email or password.' });
        const old = parseCookies(req.headers.cookie || '')[COOKIE]; if (old) await removeAuthSession(old);
        const token = crypto.randomBytes(32).toString('base64url');
        await createAuthSession(token, user);
        return json(res, 200, { user: publicUser(user) }, { 'set-cookie': sessionCookie(token) });
      }
      if (pathname === '/api/auth/logout' && method === 'POST') {
        const old = parseCookies(req.headers.cookie || '')[COOKIE]; if (old) await removeAuthSession(old);
        return json(res, 200, { ok: true }, { 'set-cookie': cookieOptions(secure) });
      }
      if (pathname === '/api/auth/me' && method === 'GET') {
        const auth = await getSession(req); return auth ? json(res, 200, { user: publicUser(auth.user) }) : json(res, 401, { error: 'Authentication required.' });
      }

      const auth = await getSession(req);
      if (!auth) return json(res, 401, { error: 'Authentication required.' });
      const parts = pathname.split('/').filter(Boolean);
      if (parts[0] === 'api' && parts[1] === 'models') {
        if (auth.user.role !== 'admin') return json(res, 403, { error: 'Administrator role required.' });
        if (parts.length > 3 || (parts[2] && !NAME_RE.test(parts[2]))) return json(res, 404, { error: 'Not found.' });
        const modelName = parts[2];
        const database = await databasePromise;
        if (database) await database.ready;
        if (method === 'GET' && !modelName) {
          const items = database && database.listModels ? await database.listModels() : Object.values(store.state.models).sort((a, b) => a.name.localeCompare(b.name));
          return json(res, 200, { items });
        }
        if (method === 'GET' && modelName) {
          const item = database && database.getModel ? await database.getModel(modelName) : store.state.models[modelName] || null;
          return item ? json(res, 200, { item }) : json(res, 404, { error: 'Model not found.' });
        }
        if ((method === 'POST' && !modelName) || (method === 'PUT' && modelName)) {
          const body = await readBody(req);
          const definition = validateModelDefinition(body, modelName || body.name);
          if (database && database.saveModel) {
            const item = await database.saveModel(definition.name, definition);
            return json(res, method === 'POST' ? 201 : 200, { item });
          }
          const exists = !!store.state.models[definition.name];
          store.state.models[definition.name] = { ...definition, createdAt: exists ? store.state.models[definition.name].createdAt : new Date().toISOString(), updatedAt: new Date().toISOString() };
          await store.save();
          return json(res, method === 'POST' && !exists ? 201 : 200, { item: store.state.models[definition.name] });
        }
        if (method === 'DELETE' && modelName) {
          const removed = database && database.deleteModel ? await database.deleteModel(modelName) : !!store.state.models[modelName];
          if (!database && removed) { delete store.state.models[modelName]; await store.save(); }
          return removed ? json(res, 200, { ok: true }) : json(res, 404, { error: 'Model not found.' });
        }
        return json(res, 405, { error: 'Method not allowed.' });
      }
      if (parts[0] === 'api' && parts[1] === 'data' && parts[2] && NAME_RE.test(parts[2])) {
        if (parts.length > 4) return json(res, 404, { error: 'Not found.' });
        const modelName = parts[2];
        const rowId = parts[3];
        const database = await databasePromise;
        if (!database || !database.getModel || !database.listModelRows || !database.createModelRow) return json(res, 501, { error: 'Model data API requires a configured SQL database.' });
        await database.ready;
        const model = await database.getModel(modelName);
        if (!model) return json(res, 404, { error: 'Model not found.' });
        const collection = model.collection || model.name;
        const action = method === 'GET' ? 'read' : method === 'POST' ? 'create' : method === 'PUT' ? 'update' : method === 'DELETE' ? 'delete' : null;
        if (!action) return json(res, 405, { error: 'Method not allowed.' });
        if (!allowed(auth.user, action, collection)) return json(res, 403, { error: 'Permission denied.' });
        if (method === 'GET' && !rowId) {
          const offset = Math.max(0, Math.min(100000, Number(url.searchParams.get('offset')) || 0));
          const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit')) || 50));
          return json(res, 200, await database.listModelRows(modelName, { limit, offset }));
        }
        if (method === 'GET' && rowId) {
          if (!database.findModelRow) return json(res, 501, { error: 'Model row lookup is unavailable.' });
          const item = await database.findModelRow(modelName, rowId);
          return item ? json(res, 200, { item }) : json(res, 404, { error: 'Record not found.' });
        }
        if (method === 'DELETE' && rowId) {
          if (!database.deleteModelRow) return json(res, 501, { error: 'Model row deletion is unavailable.' });
          const removed = await database.deleteModelRow(modelName, rowId);
          return removed ? json(res, 200, { ok: true }) : json(res, 404, { error: 'Record not found.' });
        }
        if (method === 'PUT' && rowId) {
          if (!database.updateModelRow) return json(res, 501, { error: 'Model row update is unavailable.' });
          const patch = await readBody(req);
          if (!patch || Array.isArray(patch) || typeof patch !== 'object') return json(res, 400, { error: 'Record must be a JSON object.' });
          const item = await database.updateModelRow(modelName, rowId, patch);
          return item ? json(res, 200, { item }) : json(res, 404, { error: 'Record not found.' });
        }
        if (method !== 'POST' || rowId) return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        const record = safeObject(body);
        if (!record || Array.isArray(record) || typeof record !== 'object') return json(res, 400, { error: 'Record must be a JSON object.' });
        return json(res, 201, { item: await database.createModelRow(modelName, record) });
      }
      if (parts[0] !== 'api' || parts[1] !== 'collections' || !parts[2] || !NAME_RE.test(parts[2])) return json(res, 404, { error: 'Not found.' });
      if (parts.length > 4) return json(res, 404, { error: 'Not found.' });
      const collection = parts[2];
      const id = parts[3];
      const action = method === 'GET' ? 'read' : method === 'POST' ? 'create' : method === 'PUT' ? 'update' : 'delete';
      if (!allowed(auth.user, action, collection)) return json(res, 403, { error: 'Permission denied.' });
      const database = await databasePromise;
      if (database) {
        await database.ready;
        if (method === 'GET' && !id) {
          const offset = Math.max(0, Math.min(100000, Number(url.searchParams.get('offset')) || 0));
          const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit')) || 50));
          const page = await database.list(collection, { limit, offset });
          return json(res, 200, { ...page, offset });
        }
        if (method === 'GET' && id) {
          const record = await database.find(collection, id);
          return record ? json(res, 200, { item: record }) : json(res, 404, { error: 'Record not found.' });
        }
        const body = await readBody(req);
        if (method === 'POST' && !id) {
          const record = safeObject(body);
          if (!record || Array.isArray(record) || typeof record !== 'object') return json(res, 400, { error: 'Record must be a JSON object.' });
          record.id = record.id ? String(record.id).slice(0, 80) : crypto.randomUUID();
          try { const created = await database.create(collection, record); return json(res, 201, { item: created }); }
          catch (error) { if (error.code === '23505' || error.code === 'ER_DUP_ENTRY') return json(res, 409, { error: 'Record id already exists.' }); throw error; }
        }
        if (method === 'PUT' && id) {
          const patch = safeObject(body);
          if (!patch || Array.isArray(patch) || typeof patch !== 'object') return json(res, 400, { error: 'Patch must be a JSON object.' });
          const updated = await database.update(collection, id, patch);
          return updated ? json(res, 200, { item: updated }) : json(res, 404, { error: 'Record not found.' });
        }
        if (method === 'DELETE' && id) {
          const removed = await database.remove(collection, id);
          return removed ? json(res, 200, { ok: true }) : json(res, 404, { error: 'Record not found.' });
        }
      } else {
        const rows = store.state.collections[collection] || (store.state.collections[collection] = []);
        if (method === 'GET' && !id) {
          const offset = Math.max(0, Math.min(100000, Number(url.searchParams.get('offset')) || 0));
          const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit')) || 50));
          return json(res, 200, { items: rows.slice(offset, offset + limit), total: rows.length, offset, limit });
        }
        if (method === 'GET' && id) {
          const record = rows.find(row => String(row.id) === id);
          return record ? json(res, 200, { item: record }) : json(res, 404, { error: 'Record not found.' });
        }
        const body = await readBody(req);
        if (method === 'POST' && !id) {
          const record = safeObject(body);
          if (!record || Array.isArray(record) || typeof record !== 'object') return json(res, 400, { error: 'Record must be a JSON object.' });
          record.id = record.id ? String(record.id).slice(0, 80) : crypto.randomUUID();
          if (rows.some(row => row.id === record.id)) return json(res, 409, { error: 'Record id already exists.' });
          record.createdAt = new Date().toISOString(); rows.push(record); await store.save();
          return json(res, 201, { item: record });
        }
        if (method === 'PUT' && id) {
          const index = rows.findIndex(row => String(row.id) === id);
          if (index < 0) return json(res, 404, { error: 'Record not found.' });
          const patch = safeObject(body);
          if (!patch || Array.isArray(patch) || typeof patch !== 'object') return json(res, 400, { error: 'Patch must be a JSON object.' });
          const updated = { ...rows[index], ...patch, id: rows[index].id, createdAt: rows[index].createdAt, updatedAt: new Date().toISOString() };
          rows[index] = updated; await store.save(); return json(res, 200, { item: updated });
        }
        if (method === 'DELETE' && id) {
          const index = rows.findIndex(row => String(row.id) === id);
          if (index < 0) return json(res, 404, { error: 'Record not found.' });
          rows.splice(index, 1); await store.save(); return json(res, 200, { ok: true });
        }
      }
      return json(res, 405, { error: 'Method not allowed.' });
    } catch (error) {
      return json(res, error.status || 500, { error: error.status ? error.message : 'Internal server error.' });
    }
  }
  const server = http.createServer((req, res) => { handler(req, res); });
  const ready = databasePromise.then(async db => { if (db && db.ready) await db.ready; await migrateLegacyUsers(); if (db && typeof db.pruneSessions === 'function') await db.pruneSessions(); return true; });
  server.aurora = { store, sessions, rules, database: databasePromise, ready, seedAdmin }; 
  return server;
}
function publicUser(user) { return { id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt }; }

if (require.main === module) {
  const port = Math.max(1, Math.min(65535, Number(process.env.PORT) || 8787));
  const server = createServer();
  Promise.resolve(server.aurora.ready)
    .then(() => server.aurora.seedAdmin(process.env.AURORA_ADMIN_EMAIL, process.env.AURORA_ADMIN_PASSWORD))
    .then(() => server.listen(port, () => process.stdout.write(`Aurora backend 5.3.0 listening on http://127.0.0.1:${port}\n`)))
    .catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
}
module.exports = { createServer, createStore, safeObject, validateModelDefinition, defaultRules };
