'use strict';
const { createConfiguredDatabase } = require('./database');
(async () => {
  const database = await createConfiguredDatabase();
  if (!database) throw new Error('Configure AURORA_DB_DRIVER and database connection settings first.');
  try {
    await database.ready;
    process.stdout.write(`Aurora database migrations are current (${database.driver}).\n`);
  } finally { await database.close(); }
})().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
