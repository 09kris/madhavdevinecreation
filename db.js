const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

pool.connect((err, client, release) => {
  if (err) { console.error('DB connection error:', err.message); return; }
  release();
  console.log('PostgreSQL connected via Supabase');
});

module.exports = pool;
