'use strict';
// Run from the project root: node examples/backend/server.js
// Configure AURORA_ADMIN_EMAIL and AURORA_ADMIN_PASSWORD before first startup.
const path = require('node:path');
const { createServer } = require('../../server/aurora-server');
const server = createServer({
  dataFile: path.join(__dirname, '.data', 'store.json'),
  trustProxy: true, // Safe only while this server is bound to loopback behind a trusted proxy.
  roleRules: {
    admin: { '*': ['read', 'create', 'update', 'delete'] },
    manager: { customers: ['read', 'create', 'update'], catalog: ['read'] },
    user: { catalog: ['read'] }
  }
});
server.aurora.store.seedAdmin(process.env.AURORA_ADMIN_EMAIL, process.env.AURORA_ADMIN_PASSWORD)
  .then(() => server.listen(Number(process.env.PORT) || 8787, '127.0.0.1', () => console.log('Aurora API listening on http://127.0.0.1:' + (process.env.PORT || 8787))))
  .catch(error => { console.error(error.message); process.exitCode = 1; });
