'use strict';

/* Aurora 5.2 SQL adapter. Drivers are optional peer runtime dependencies:
 * PostgreSQL: pg; MySQL: mysql2. No SQL or identifiers are accepted from users.
 */
const crypto = require('node:crypto');

const MIGRATIONS = [
  {
    id: '0001_records',
    postgres: [
      `CREATE TABLE IF NOT EXISTS aurora_records (
        collection VARCHAR(40) NOT NULL,
        id VARCHAR(80) NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (collection, id)
      )`,
      'CREATE INDEX IF NOT EXISTS aurora_records_collection_created_idx ON aurora_records (collection, created_at DESC)'
    ],
    mysql: [
      `CREATE TABLE IF NOT EXISTS aurora_records (
        collection VARCHAR(40) NOT NULL,
        id VARCHAR(80) NOT NULL,
        data JSON NOT NULL,
        created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (collection, id),
        KEY aurora_records_collection_created_idx (collection, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    ]
  },
  {
    id: '0002_auth',
    postgres: [
      `CREATE TABLE IF NOT EXISTS aurora_users (
        id VARCHAR(80) PRIMARY KEY,
        email VARCHAR(254) NOT NULL UNIQUE,
        name VARCHAR(80) NOT NULL DEFAULT '',
        role VARCHAR(40) NOT NULL DEFAULT 'user',
        password_salt VARCHAR(64) NOT NULL,
        password_hash VARCHAR(256) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS aurora_sessions (
        token_hash CHAR(64) PRIMARY KEY,
        user_id VARCHAR(80) NOT NULL REFERENCES aurora_users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`,
      'CREATE INDEX IF NOT EXISTS aurora_sessions_expires_idx ON aurora_sessions (expires_at)',
      'CREATE INDEX IF NOT EXISTS aurora_users_email_idx ON aurora_users (email)'
    ],
    mysql: [
      `CREATE TABLE IF NOT EXISTS aurora_users (
        id VARCHAR(80) NOT NULL PRIMARY KEY,
        email VARCHAR(254) NOT NULL UNIQUE,
        name VARCHAR(80) NOT NULL DEFAULT '',
        role VARCHAR(40) NOT NULL DEFAULT 'user',
        password_salt VARCHAR(64) NOT NULL,
        password_hash VARCHAR(256) NOT NULL,
        created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        KEY aurora_users_email_idx (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      `CREATE TABLE IF NOT EXISTS aurora_sessions (
        token_hash CHAR(64) NOT NULL PRIMARY KEY,
        user_id VARCHAR(80) NOT NULL,
        expires_at TIMESTAMP(3) NOT NULL,
        created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        KEY aurora_sessions_expires_idx (expires_at),
        CONSTRAINT aurora_sessions_user_fk FOREIGN KEY (user_id) REFERENCES aurora_users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    ]
  },
  {
    id: '0003_model_registry',
    postgres: [
      `CREATE TABLE IF NOT EXISTS aurora_model_schemas (
        name VARCHAR(40) PRIMARY KEY,
        definition JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`,
      'CREATE INDEX IF NOT EXISTS aurora_model_schemas_updated_idx ON aurora_model_schemas (updated_at DESC)'
    ],
    mysql: [
      `CREATE TABLE IF NOT EXISTS aurora_model_schemas (
        name VARCHAR(40) NOT NULL PRIMARY KEY,
        definition JSON NOT NULL,
        created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        KEY aurora_model_schemas_updated_idx (updated_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    ]
  }
];

function createDatabaseAdapter(options = {}) {
  const driver = String(options.driver || '').toLowerCase();
  if (!['postgres', 'mysql'].includes(driver)) throw new Error('Database driver must be postgres or mysql.');
  const pool = options.pool;
  if (!pool) throw new Error('A database pool is required.');
  const dialect = driver;
  const placeholder = i => dialect === 'postgres' ? `$${i}` : '?';
  const query = async (sql, params = [], executor = pool) => {
    if (dialect === 'postgres') return executor.query(sql, params);
    if (typeof executor.execute === 'function') {
      const [rows, fields] = await executor.execute(sql, params);
      return { rows, rowCount: Array.isArray(rows) ? rows.length : (rows.affectedRows || 0), fields };
    }
    const [rows] = await executor.query(sql, params);
    return { rows, rowCount: Array.isArray(rows) ? rows.length : (rows.affectedRows || 0) };
  };
  const normalize = row => {
    if (!row) return null;
    let data = row.data;
    if (typeof data === 'string') data = JSON.parse(data);
    return data;
  };
  async function transaction(work) {
    if (dialect === 'postgres') {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await work(client);
        await client.query('COMMIT');
        return result;
      } catch (error) { await client.query('ROLLBACK'); throw error; }
      finally { client.release(); }
    }
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) { await connection.rollback(); throw error; }
    finally { connection.release(); }
  }
  async function migrate() {
    const createHistory = dialect === 'postgres'
      ? `CREATE TABLE IF NOT EXISTS aurora_schema_migrations (id VARCHAR(120) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)`
      : `CREATE TABLE IF NOT EXISTS aurora_schema_migrations (id VARCHAR(120) PRIMARY KEY, applied_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`;
    await query(createHistory);
    const existing = await query('SELECT id FROM aurora_schema_migrations');
    const applied = new Set((existing.rows || []).map(row => row.id));
    for (const migration of MIGRATIONS) {
      if (applied.has(migration.id)) continue;
      await transaction(async connection => {
        for (const statement of migration[dialect]) await query(statement, [], connection);
        await query(`INSERT INTO aurora_schema_migrations (id) VALUES (${placeholder(1)})`, [migration.id], connection);
      });
    }
    return { applied: MIGRATIONS.map(m => m.id) };
  }
  async function list(collection, { limit = 50, offset = 0 } = {}) {
    const p = [collection, limit, offset];
    const rows = await query(`SELECT data FROM aurora_records WHERE collection = ${placeholder(1)} ORDER BY created_at DESC LIMIT ${placeholder(2)} OFFSET ${placeholder(3)}`, p);
    const count = await query(`SELECT COUNT(*) AS total FROM aurora_records WHERE collection = ${placeholder(1)}`, [collection]);
    const raw = count.rows && count.rows[0] ? count.rows[0].total : 0;
    return { items: (rows.rows || []).map(normalize), total: Number(raw), limit, offset };
  }
  async function find(collection, id) {
    const result = await query(`SELECT data FROM aurora_records WHERE collection = ${placeholder(1)} AND id = ${placeholder(2)}`, [collection, id]);
    return normalize(result.rows && result.rows[0]);
  }
  async function create(collection, input) {
    const record = { ...input, id: input.id ? String(input.id) : crypto.randomUUID(), createdAt: new Date().toISOString() };
    const jsonValue = JSON.stringify(record);
    const dataParam = dialect === 'postgres' ? `${placeholder(3)}::jsonb` : placeholder(3);
    await query(`INSERT INTO aurora_records (collection, id, data) VALUES (${placeholder(1)}, ${placeholder(2)}, ${dataParam})`, [collection, record.id, jsonValue]);
    return record;
  }
  async function update(collection, id, patch) {
    return transaction(async connection => {
      const select = dialect === 'postgres'
        ? `SELECT data FROM aurora_records WHERE collection = ${placeholder(1)} AND id = ${placeholder(2)} FOR UPDATE`
        : `SELECT data FROM aurora_records WHERE collection = ${placeholder(1)} AND id = ${placeholder(2)} FOR UPDATE`;
      const found = await query(select, [collection, id], connection);
      const current = normalize(found.rows && found.rows[0]);
      if (!current) return null;
      const updated = { ...current, ...patch, id: current.id, createdAt: current.createdAt, updatedAt: new Date().toISOString() };
      const dataParam = dialect === 'postgres' ? `${placeholder(3)}::jsonb` : placeholder(1);
      const updateParams = dialect === 'postgres' ? [collection, id, JSON.stringify(updated)] : [JSON.stringify(updated), collection, id];
      const collectionParam = dialect === 'postgres' ? placeholder(1) : placeholder(2);
      const idParam = dialect === 'postgres' ? placeholder(2) : placeholder(3);
      await query(`UPDATE aurora_records SET data = ${dataParam}, updated_at = CURRENT_TIMESTAMP WHERE collection = ${collectionParam} AND id = ${idParam}`, updateParams, connection);
      return updated;
    });
  }
  async function remove(collection, id) {
    const result = await query(`DELETE FROM aurora_records WHERE collection = ${placeholder(1)} AND id = ${placeholder(2)}`, [collection, id]);
    return result.rowCount > 0;
  }
  const userFromRow = row => !row ? null : ({
    id: row.id, email: row.email, name: row.name, role: row.role,
    salt: row.password_salt, hash: row.password_hash,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString()
  });
  async function getUserByEmail(email) {
    const result = await query(`SELECT id, email, name, role, password_salt, password_hash, created_at FROM aurora_users WHERE email = ${placeholder(1)}`, [email]);
    return userFromRow(result.rows && result.rows[0]);
  }
  async function getUserById(id) {
    const result = await query(`SELECT id, email, name, role, password_salt, password_hash, created_at FROM aurora_users WHERE id = ${placeholder(1)}`, [id]);
    return userFromRow(result.rows && result.rows[0]);
  }
  async function createUser(user) {
    await query(`INSERT INTO aurora_users (id, email, name, role, password_salt, password_hash, created_at) VALUES (${placeholder(1)}, ${placeholder(2)}, ${placeholder(3)}, ${placeholder(4)}, ${placeholder(5)}, ${placeholder(6)}, ${placeholder(7)})`, [user.id, user.email, user.name, user.role, user.salt, user.hash, user.createdAt]);
    return user;
  }
  async function promoteUser(email) {
    await query(`UPDATE aurora_users SET role = ${placeholder(1)} WHERE email = ${placeholder(2)}`, ['admin', email]);
  }
  async function createSession(tokenHash, userId, expiresAt) {
    await query(`INSERT INTO aurora_sessions (token_hash, user_id, expires_at) VALUES (${placeholder(1)}, ${placeholder(2)}, ${placeholder(3)})`, [tokenHash, userId, new Date(expiresAt).toISOString()]);
  }
  async function getSession(tokenHash) {
    const result = await query(`SELECT token_hash, user_id, expires_at FROM aurora_sessions WHERE token_hash = ${placeholder(1)} AND expires_at > ${dialect === 'postgres' ? 'CURRENT_TIMESTAMP' : 'CURRENT_TIMESTAMP(3)'}`, [tokenHash]);
    const row = result.rows && result.rows[0];
    if (!row) return null;
    return { tokenHash: row.token_hash, userId: row.user_id, expiresAt: new Date(row.expires_at).getTime() };
  }
  async function deleteSession(tokenHash) {
    await query(`DELETE FROM aurora_sessions WHERE token_hash = ${placeholder(1)}`, [tokenHash]);
  }
  async function pruneSessions() { await query('DELETE FROM aurora_sessions WHERE expires_at <= CURRENT_TIMESTAMP'); }
  function normalizeDefinition(row) {
    if (!row) return null;
    let definition = row.definition;
    if (typeof definition === 'string') definition = JSON.parse(definition);
    return { ...definition, name: row.name,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : new Date(row.updated_at).toISOString() };
  }
  async function listModels() {
    const result = await query('SELECT name, definition, created_at, updated_at FROM aurora_model_schemas ORDER BY name ASC');
    return (result.rows || []).map(normalizeDefinition);
  }
  async function getModel(name) {
    const result = await query(`SELECT name, definition, created_at, updated_at FROM aurora_model_schemas WHERE name = ${placeholder(1)}`, [name]);
    return normalizeDefinition(result.rows && result.rows[0]);
  }
  const sqlIdent = value => {
    const text = String(value || '');
    if (!/^[A-Za-z][A-Za-z0-9_-]{0,62}$/.test(text)) throw new Error('Unsafe SQL identifier: ' + text);
    return dialect === 'postgres' ? `"${text}"` : `\`${text}\``;
  };
  const physicalTable = collection => 'aurora_data_' + String(collection).replace(/-/g, '_');
  const sqlType = type => ({
    string: dialect === 'postgres' ? 'VARCHAR(255)' : 'VARCHAR(255)',
    text: 'TEXT', integer: dialect === 'postgres' ? 'BIGINT' : 'BIGINT',
    number: dialect === 'postgres' ? 'DOUBLE PRECISION' : 'DOUBLE',
    boolean: dialect === 'postgres' ? 'BOOLEAN' : 'TINYINT(1)',
    date: 'DATE', datetime: dialect === 'postgres' ? 'TIMESTAMPTZ' : 'DATETIME(3)',
    json: dialect === 'postgres' ? 'JSONB' : 'JSON'
  })[type];
  async function syncPhysicalModel(definition) {
    const table = physicalTable(definition.collection || definition.name);
    const relationKeys = new Set((definition.relations || []).filter(item => item.type === 'belongsTo').map(item => item.foreignKey));
    const columns = [
      `${sqlIdent('id')} VARCHAR(80) NOT NULL PRIMARY KEY`,
      ...definition.fields.filter(field => !['createdAt', 'updatedAt'].includes(field.name)).map(field => `${sqlIdent(field.name)} ${relationKeys.has(field.name) ? 'VARCHAR(80)' : sqlType(field.type)}${field.required ? ' NOT NULL' : ' NULL'}`),
      `${sqlIdent('createdAt')} ${dialect === 'postgres' ? 'TIMESTAMPTZ' : 'DATETIME(3)'} NOT NULL DEFAULT CURRENT_TIMESTAMP`,
      `${sqlIdent('updatedAt')} ${dialect === 'postgres' ? 'TIMESTAMPTZ' : 'DATETIME(3)'} NULL`
    ];
    const create = dialect === 'postgres'
      ? `CREATE TABLE IF NOT EXISTS ${sqlIdent(table)} (${columns.join(', ')})`
      : `CREATE TABLE IF NOT EXISTS ${sqlIdent(table)} (${columns.join(', ')}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`;
    await query(create);
    // Additive-only evolution: never silently drop or change persisted columns.
    let existing;
    if (dialect === 'postgres') {
      const result = await query('SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1', [table]);
      existing = new Set((result.rows || []).map(row => row.column_name));
    } else {
      const result = await query('SELECT COLUMN_NAME AS column_name FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ?', [table]);
      existing = new Set((result.rows || []).map(row => row.column_name));
    }
    for (const field of definition.fields.filter(field => !['createdAt', 'updatedAt'].includes(field.name))) {
      if (existing.has(field.name)) continue;
      await query(`ALTER TABLE ${sqlIdent(table)} ADD COLUMN ${sqlIdent(field.name)} ${relationKeys.has(field.name) ? 'VARCHAR(80)' : sqlType(field.type)} NULL`);
      existing.add(field.name);
    }
    for (const systemField of ['createdAt', 'updatedAt']) {
      if (existing.has(systemField)) continue;
      await query(`ALTER TABLE ${sqlIdent(table)} ADD COLUMN ${sqlIdent(systemField)} ${dialect === 'postgres' ? 'TIMESTAMPTZ' : 'DATETIME(3)'} ${systemField === 'createdAt' ? 'NOT NULL DEFAULT CURRENT_TIMESTAMP' : 'NULL'}`);
    }
    for (const field of definition.fields.filter(field => field.unique && !['createdAt', 'updatedAt'].includes(field.name))) {
      const indexName = ('aurora_uq_' + table + '_' + field.name).slice(0, 60);
      if (dialect === 'postgres') {
        await query(`CREATE UNIQUE INDEX IF NOT EXISTS ${sqlIdent(indexName)} ON ${sqlIdent(table)} (${sqlIdent(field.name)})`);
      } else {
        const found = await query('SELECT INDEX_NAME FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?', [table, indexName]);
        if (!(found.rows || []).length) await query(`ALTER TABLE ${sqlIdent(table)} ADD UNIQUE INDEX ${sqlIdent(indexName)} (${sqlIdent(field.name)})`);
      }
    }
    return { table, columns: [...existing] };
  }
  async function syncModelRelations(definition) {
    for (const relation of (definition.relations || []).filter(item => item.type === 'belongsTo')) {
      const target = await getModel(relation.model);
      if (!target) throw Object.assign(new Error(`Relation target model not found: ${relation.model}`), { status: 400 });
      const sourceTable = sqlIdent(physicalTable(definition.collection || definition.name));
      const targetTable = sqlIdent(physicalTable(target.collection || target.name));
      const constraint = ('aurora_fk_' + physicalTable(definition.collection || definition.name) + '_' + relation.foreignKey).slice(0, 60);
      let exists = false;
      if (dialect === 'postgres') {
        const result = await query(`SELECT constraint_name FROM information_schema.table_constraints WHERE constraint_schema = current_schema() AND table_name = $1 AND constraint_name = $2 AND constraint_type = 'FOREIGN KEY'`, [physicalTable(definition.collection || definition.name), constraint]);
        exists = (result.rows || []).length > 0;
      } else {
        const result = await query('SELECT CONSTRAINT_NAME FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_NAME = ?', [physicalTable(definition.collection || definition.name), constraint]);
        exists = (result.rows || []).length > 0;
      }
      if (!exists) await query(`ALTER TABLE ${sourceTable} ADD CONSTRAINT ${sqlIdent(constraint)} FOREIGN KEY (${sqlIdent(relation.foreignKey)}) REFERENCES ${targetTable} (${sqlIdent('id')}) ON UPDATE CASCADE ON DELETE RESTRICT`);
    }
  }
  async function saveModel(name, definition) {
    await syncPhysicalModel(definition);
    const json = JSON.stringify(definition);
    if (dialect === 'postgres') {
      await query(`INSERT INTO aurora_model_schemas (name, definition) VALUES ($1, $2::jsonb) ON CONFLICT (name) DO UPDATE SET definition = EXCLUDED.definition, updated_at = CURRENT_TIMESTAMP`, [name, json]);
    } else {
      await query(`INSERT INTO aurora_model_schemas (name, definition) VALUES (?, ?) ON DUPLICATE KEY UPDATE definition = VALUES(definition), updated_at = CURRENT_TIMESTAMP(3)`, [name, json]);
    }
    await syncModelRelations(definition);
    return getModel(name);
  }
  async function listModelRows(name, { limit = 50, offset = 0 } = {}) {
    const model = await getModel(name);
    if (!model) return null;
    const table = sqlIdent(physicalTable(model.collection || model.name));
    const rows = await query(`SELECT * FROM ${table} ORDER BY ${sqlIdent('createdAt')} DESC LIMIT ${placeholder(1)} OFFSET ${placeholder(2)}`, [limit, offset]);
    const count = await query(`SELECT COUNT(*) AS total FROM ${table}`);
    return { items: rows.rows || [], total: Number(count.rows?.[0]?.total || 0), limit, offset };
  }
  function normalizeModelRecord(model, input, current = null) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw Object.assign(new Error('Record must be a JSON object.'), { status: 400 });
    const fields = new Map((model.fields || []).map(field => [field.name, field]));
    const record = current ? { ...current } : { id: input.id ? String(input.id) : crypto.randomUUID(), createdAt: new Date().toISOString() };
    for (const [key, value] of Object.entries(input)) {
      if (['id', 'createdAt', 'updatedAt'].includes(key)) continue;
      const field = fields.get(key);
      if (!field) throw Object.assign(new Error('Unknown field: ' + key), { status: 400 });
      if (value === null && field.required) throw Object.assign(new Error('Field is required: ' + key), { status: 400 });
      const validators = {
        string: v => typeof v === 'string' && v.length <= (field.maxLength || 255),
        text: v => typeof v === 'string' && v.length <= 5000,
        integer: v => Number.isSafeInteger(v), number: v => typeof v === 'number' && Number.isFinite(v),
        boolean: v => typeof v === 'boolean', date: v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)),
        datetime: v => typeof v === 'string' && !Number.isNaN(Date.parse(v)), json: v => v !== undefined
      };
      if (value !== null && (!validators[field.type] || !validators[field.type](value))) throw Object.assign(new Error('Invalid value for field: ' + key), { status: 400 });
      record[key] = value;
    }
    for (const field of model.fields.filter(field => !['createdAt', 'updatedAt'].includes(field.name))) {
      if (field.required && (record[field.name] === undefined || record[field.name] === null || record[field.name] === '')) throw Object.assign(new Error('Field is required: ' + field.name), { status: 400 });
    }
    if (current) { record.id = current.id; record.createdAt = current.createdAt; record.updatedAt = new Date().toISOString(); }
    else record.updatedAt = null;
    return record;
  }
  async function createModelRow(name, input) {
    const model = await getModel(name); if (!model) return null;
    const record = normalizeModelRecord(model, input);
    const keys = Object.keys(record); const table = sqlIdent(physicalTable(model.collection || model.name));
    const values = keys.map(key => record[key]);
    const marks = values.map((_, i) => placeholder(i + 1));
    await query(`INSERT INTO ${table} (${keys.map(sqlIdent).join(', ')}) VALUES (${marks.join(', ')})`, values);
    return record;
  }
  async function findModelRow(name, id) {
    const model = await getModel(name); if (!model) return null;
    const result = await query(`SELECT * FROM ${sqlIdent(physicalTable(model.collection || model.name))} WHERE ${sqlIdent('id')} = ${placeholder(1)}`, [String(id)]);
    return result.rows && result.rows[0] || null;
  }
  async function updateModelRow(name, id, patch) {
    const model = await getModel(name); if (!model) return null;
    return transaction(async connection => {
      const table = sqlIdent(physicalTable(model.collection || model.name));
      const selected = await query(`SELECT * FROM ${table} WHERE ${sqlIdent('id')} = ${placeholder(1)} FOR UPDATE`, [String(id)], connection);
      const current = selected.rows && selected.rows[0]; if (!current) return null;
      const updated = normalizeModelRecord(model, patch, current);
      const keys = Object.keys(patch).filter(key => !['id', 'createdAt', 'updatedAt'].includes(key));
      if (!keys.length) return updated;
      const values = keys.map(key => updated[key]);
      const assignments = keys.map((key, index) => `${sqlIdent(key)} = ${placeholder(index + 1)}`);
      values.push(updated.updatedAt, String(id));
      assignments.push(`${sqlIdent('updatedAt')} = ${placeholder(values.length - 1)}`);
      await query(`UPDATE ${table} SET ${assignments.join(', ')} WHERE ${sqlIdent('id')} = ${placeholder(values.length)}`, values, connection);
      return updated;
    });
  }
  async function deleteModelRow(name, id) {
    const model = await getModel(name); if (!model) return false;
    const result = await query(`DELETE FROM ${sqlIdent(physicalTable(model.collection || model.name))} WHERE ${sqlIdent('id')} = ${placeholder(1)}`, [String(id)]);
    return result.rowCount > 0;
  }
  async function deleteModel(name) {
    const result = await query(`DELETE FROM aurora_model_schemas WHERE name = ${placeholder(1)}`, [name]);
    return result.rowCount > 0;
  }
  return {
    driver, ready: migrate(), migrate,
    health: async () => { await query('SELECT 1 AS ok'); return { ok: true, driver, authStorage: 'sql' }; },
    list, find, create, update, remove,
    getUserByEmail, getUserById, createUser, promoteUser,
    listModels, getModel, saveModel, deleteModel, syncPhysicalModel, syncModelRelations, listModelRows, createModelRow, findModelRow, updateModelRow, deleteModelRow,
    createSession, getSession, deleteSession, pruneSessions,
    close: async () => { if (typeof pool.end === 'function') await pool.end(); }
  };
}

async function createConfiguredDatabase(env = process.env) {
  const driver = String(env.AURORA_DB_DRIVER || '').toLowerCase();
  const connectionString = env.AURORA_DATABASE_URL || '';
  if (!driver && !connectionString) return null;
  const selected = driver || (/^mysql:/i.test(connectionString) ? 'mysql' : 'postgres');
  if (!['postgres', 'mysql'].includes(selected)) throw new Error('AURORA_DB_DRIVER must be postgres or mysql.');
  let pool;
  if (selected === 'postgres') {
    let pg; try { pg = require('pg'); } catch (_) { throw new Error('Install optional PostgreSQL driver: npm install pg'); }
    pool = new pg.Pool(connectionString ? { connectionString, max: 10, idleTimeoutMillis: 30000 } : {
      host: env.AURORA_DB_HOST || '127.0.0.1', port: Number(env.AURORA_DB_PORT) || 5432,
      database: env.AURORA_DB_NAME, user: env.AURORA_DB_USER, password: env.AURORA_DB_PASSWORD,
      max: 10, idleTimeoutMillis: 30000, ssl: env.AURORA_DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined
    });
  } else {
    let mysql; try { mysql = require('mysql2/promise'); } catch (_) { throw new Error('Install optional MySQL driver: npm install mysql2'); }
    pool = mysql.createPool(connectionString || {
      host: env.AURORA_DB_HOST || '127.0.0.1', port: Number(env.AURORA_DB_PORT) || 3306,
      database: env.AURORA_DB_NAME, user: env.AURORA_DB_USER, password: env.AURORA_DB_PASSWORD,
      waitForConnections: true, connectionLimit: 10, charset: 'utf8mb4'
    });
  }
  return createDatabaseAdapter({ driver: selected, pool });
}

module.exports = { createDatabaseAdapter, createConfiguredDatabase, MIGRATIONS };
