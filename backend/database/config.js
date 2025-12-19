const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

// Явно загружаем .env файл из текущей директории
const envPath = path.join(__dirname, '.env');
console.log('Loading .env from:', envPath);

if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
  console.log('.env file loaded successfully');
} else {
  console.log('.env file not found, using defaults');
  require('dotenv').config();
}

console.log('Database configuration:');
console.log('- Host:', process.env.DB_HOST);
console.log('- Port:', process.env.DB_PORT);
console.log('- Database:', process.env.DB_NAME);
console.log('- User:', process.env.DB_USER);
console.log('- Password set:', process.env.DB_PASSWORD ? 'Yes' : 'No');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'witchride_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 10,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 5000,
  ssl: false
});

// Проверка подключения
pool.connect((err, client, release) => {
  if (err) {
    console.error('Database connection error:', err.message);
    console.error('\nCheck if:');
    console.error('1. Password in .env is correct');
    console.error('2. Database "witchride_db" exists');
  } else {
    console.log('✅ Connected to PostgreSQL!');
    client.query('SELECT current_database() as db, current_user as user', (err, result) => {
      if (!err) {
        console.log('Connection info:', result.rows[0]);
      }
      release();
    });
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
      return { success: false, error: error.message };
    }
  }
};