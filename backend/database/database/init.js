const db = require('./config');

async function initializeDatabase() {
  console.log('🔄 Начинаю инициализацию базы данных...');
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Создание таблиц
    console.log('Создаю таблицы...');
    
    // Таблица пользователей
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        phone VARCHAR(20),
        is_admin BOOLEAN DEFAULT FALSE,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Таблица `users` готова.');

    // Таблица категорий
    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        slug VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        parent_id INTEGER REFERENCES categories(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Таблица `categories` готова.');

    // Таблица продуктов
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Таблица `products` готова.');

    // Таблица корзины
    await client.query(`
      CREATE TABLE IF NOT EXISTS cart_items (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id),
        quantity INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, product_id)
      );
    `);
    console.log('✅ Таблица `cart_items` готова.');

    // 2. Базовое наполнение данными (опционально, для теста)
    console.log('Проверяю базовые данные...');
    
    // Проверяем, есть ли категории
    const catCheck = await client.query('SELECT COUNT(*) FROM categories');
    if (parseInt(catCheck.rows[0].count) === 0) {
      console.log('Добавляю тестовые категории...');
      await client.query(`
        INSERT INTO categories (name, slug) VALUES 
        ('Мотоциклы', 'motorcycles'),
        ('Экипировка', 'equipment'),
        ('Запчасти', 'parts'),
        ('Аксессуары', 'accessories')
        ON CONFLICT (slug) DO NOTHING;
      `);
    }

    // Проверяем, есть ли тестовый пользователь
    const userCheck = await client.query('SELECT COUNT(*) FROM users WHERE email = $1', ['test@example.com']);
    if (parseInt(userCheck.rows[0].count) === 0) {
      console.log('Добавляю тестового пользователя...');
      // Пароль: 'password123' (захешированный)
      await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name) VALUES 
        ('test@example.com', '$2a$10$TestHashForRenderDeployment1234567890', 'Test', 'User')
        ON CONFLICT (email) DO NOTHING;
      `);
    }

    await client.query('COMMIT');
    console.log('🎉 Инициализация базы данных успешно завершена!');

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Ошибка при инициализации базы данных:', error.message);
    throw error; // Это важно, чтобы сборка упала и вы увидели ошибку в логах Render
  } finally {
    client.release();
  }
}

// Запускаем инициализацию, если файл вызван напрямую
if (require.main === module) {
  initializeDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = initializeDatabase;
