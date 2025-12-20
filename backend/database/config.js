const { Pool } = require('pg');

// На Render используем только переменные окружения
const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 10,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 5000,
  ssl: process.env.DB_SSL === 'true' ? { 
    rejectUnauthorized: false 
  } : false
});

// Проверка подключения
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Database connection error:', err.message);
    console.error('Current environment:', {
      DB_HOST: process.env.DB_HOST || 'NOT SET',
      DB_USER: process.env.DB_USER || 'NOT SET',
      DB_NAME: process.env.DB_NAME || 'NOT SET',
      DB_PORT: process.env.DB_PORT || '5432 (default)',
      DB_SSL: process.env.DB_SSL || 'NOT SET'
    });
  } else {
    console.log('✅ Connected to PostgreSQL!');
    console.log('Database info:', {
      host: process.env.DB_HOST,
      database: process.env.DB_NAME,
      user: process.env.DB_USER
    });
    release();
  }
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL error:', err.message);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  testConnection: async () => {
    try {
      const client = await pool.connect();
      const result = await client.query('SELECT 1 as test');
      client.release();
      return { success: true, data: result.rows[0] };
    } catch (error) {
      return { 
        success: false, 
        error: error.message
      };
    }
  }
};
