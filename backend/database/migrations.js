const db = require('./config');

async function checkExistingTables() {
  try {
    const result = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    
    console.log('Existing tables:');
    if (result.rows.length > 0) {
      result.rows.forEach(row => console.log('  -', row.table_name));
    } else {
      console.log('  No tables found');
    }
    return result.rows;
  } catch (error) {
    console.error('Error checking tables:', error.message);
    return [];
  }
}

async function runMigrations() {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    console.log('Starting database migrations...');

    // Проверим существующие таблицы
    const existingTables = await checkExistingTables();
    const tableNames = existingTables.map(t => t.table_name);

    // 1. Таблица пользователей
    if (!tableNames.includes('users')) {
      await client.query(`
        CREATE TABLE users (
          id SERIAL PRIMARY KEY,
          email VARCHAR(255) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          first_name VARCHAR(100),
          last_name VARCHAR(100),
          phone VARCHAR(20),
          address TEXT,
          is_admin BOOLEAN DEFAULT FALSE,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log('Created users table');
    } else {
      console.log('Users table already exists');
    }

    // 2. Таблица категорий
    if (!tableNames.includes('categories')) {
      await client.query(`
        CREATE TABLE categories (
          id SERIAL PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          slug VARCHAR(100) UNIQUE NOT NULL,
          description TEXT,
          parent_id INTEGER REFERENCES categories(id),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log('Created categories table');
    } else {
      console.log('Categories table already exists');
    }

    // 3. Таблица продуктов
    if (!tableNames.includes('products')) {
      await client.query(`
        CREATE TABLE products (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          slug VARCHAR(255) UNIQUE NOT NULL,
          description TEXT,
          price DECIMAL(10, 2) NOT NULL,
          category_id INTEGER REFERENCES categories(id),
          brand VARCHAR(100),
          image_url VARCHAR(500),
          in_stock BOOLEAN DEFAULT TRUE,
          stock_quantity INTEGER DEFAULT 0,
          is_featured BOOLEAN DEFAULT FALSE,
          is_new BOOLEAN DEFAULT FALSE,
          specs JSONB,
          features JSONB,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log('Created products table');
    } else {
      console.log('Products table already exists');
    }

    // 4. Таблица корзины
    if (!tableNames.includes('cart_items')) {
      await client.query(`
        CREATE TABLE cart_items (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          product_id INTEGER REFERENCES products(id),
          quantity INTEGER DEFAULT 1,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user_id, product_id)
        );
      `);
      console.log('Created cart_items table');
    } else {
      console.log('Cart_items table already exists');
    }

    await client.query('COMMIT');
    console.log('All migrations completed successfully!');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration error:', error.message);
    throw error;
  } finally {
    client.release();
  }
}

// Основная функция
async function main() {
  try {
    console.log('Testing database connection...');
    const connTest = await db.testConnection();
    
    if (!connTest.success) {
      console.error('Cannot connect to database:', connTest.error);
      process.exit(1);
    }
    
    console.log('Database connection OK');
    await runMigrations();
    
    console.log('Database is ready!');
    process.exit(0);
  } catch (err) {
    console.error('Failed to run migrations:', err.message);
    process.exit(1);
  }
}

main();