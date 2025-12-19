const { Pool } = require('pg');
require('dotenv').config();

console.log('🧪 Testing PostgreSQL connection...');
console.log('Environment variables:');
console.log('DB_USER:', process.env.DB_USER);
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '*****' : 'NOT SET!');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'witchride_db',
  user: 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function testConnection() {
  try {
    const client = await pool.connect();
    console.log('✅ Successfully connected to PostgreSQL!');
    
    // Проверим базы данных
    const result = await client.query('SELECT datname FROM pg_database');
    console.log('📊 Available databases:');
    result.rows.forEach(row => console.log('  -', row.datname));
    
    client.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    
    // Попробуем распространенные пароли
    const commonPasswords = ['postgres', 'password', '123456', 'admin', 'root'];
    console.log('\nTrying common passwords...');
    
    for (const password of commonPasswords) {
      try {
        const testPool = new Pool({
          host: 'localhost',
          port: 5432,
          user: 'postgres',
          password: password,
        });
        const testClient = await testPool.connect();
        console.log(`✅ Connected with password: "${password}"`);
        testClient.release();
        testPool.end();
        
        console.log(`\nSolution: Set DB_PASSWORD=${password} in .env file`);
        process.exit(1);
      } catch (e) {
        // Пароль не подошел
      }
    }
    
    console.log('\nSolutions:');
    console.log('1. Start PostgreSQL service');
    console.log('2. Check password in pgAdmin');
    console.log('3. Reset password: ALTER USER postgres WITH PASSWORD \'new_password\';');
    process.exit(1);
  }
}

testConnection();