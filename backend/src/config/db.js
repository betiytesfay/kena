const { Pool } = require('pg');
const env = require('./env');

const isRemote =
    env.databaseUrl.includes('render.com') ||
    env.databaseUrl.includes('sslmode=require') ||
    env.nodeEnv === 'production';

const pool = new Pool({
    connectionString: env.databaseUrl,
    ssl: isRemote ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
    console.error('[db] Unexpected PostgreSQL pool error:', err.message);
});

async function query(text, params = []) {
    return pool.query(text, params);
}

async function getClient() {
    return pool.connect();
}

module.exports = {
    pool,
    query,
    getClient,
};
