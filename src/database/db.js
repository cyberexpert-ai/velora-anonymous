'use strict';
const { Pool } = require('pg');
const config = require('../config/config');
const { logger } = require('../middleware/logger');

let pool;

async function connectDB() {
  pool = new Pool({
    connectionString: config.db.connectionString,
    ssl: config.db.ssl,
    max: config.db.max,
    idleTimeoutMillis: config.db.idleTimeoutMillis,
    connectionTimeoutMillis: config.db.connectionTimeoutMillis,
  });

  pool.on('error', (err) => {
    logger.error('Unexpected DB pool error:', err);
  });

  const client = await pool.connect();
  await client.query('SELECT NOW()');
  client.release();

  await initSchema();
  logger.info('✅ PostgreSQL connected & schema initialized');
}

async function query(text, params) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    if (duration > 1000) {
      logger.warn(`Slow query (${duration}ms): ${text}`);
    }
    return res;
  } catch (err) {
    logger.error(`DB Query Error: ${err.message}\nQuery: ${text}`);
    throw err;
  }
}

async function getClient() {
  return pool.connect();
}

async function initSchema() {
  const schema = require('fs').readFileSync(
    require('path').join(__dirname, 'schema.sql'),
    'utf8'
  );
  await pool.query(schema);
}

module.exports = { connectDB, query, getClient };
