// database/init.js
const db = require('./config');

// Ваши данные о товарах из frontend/scripts/products-data.js
const PRODUCTS_DATA = {
    'yamaha': {
        name: 'Yamaha YZF-R1',
        category: 'motorcycles',
        price: 1250000.00,
        description: 'Легендарный спортивный мотоцикл Yamaha YZF-R1 сочетает в себе передовые технологии и агрессивный дизайн. Мощный 4-цилиндровый двигатель объемом 998 см³ выдает 200 лошадиных сил.',
        image: 'photo/yamaha1.jpg'
    },
    'harley': {
        name: 'Harley-Davidson Street Glide',
        category: 'motorcycles',
        price: 1890000.00,
        description: 'Легендарный круизер Harley-Davidson Street Glide - это воплощение американской мотоциклетной культуры.',
        image: 'photo/harley1.jpg'
    },
    'kawasaki': {
        name: 'Kawasaki Ninja 650',
        category: 'motorcycles',
        price: 850000.00,
        description: 'Kawasaki Ninja 650 - идеальный спортбайк для города и загородных поездок.',
        image: 'photo/kawa1.jpg'
    },
    'honda': {
        name: 'Honda CBR1000RR',
        category: 'motorcycles',
        price: 1350000.00,
        description: 'Honda CBR1000RR - это легендарный спортбайк, сочетающий в себе передовые технологии и проверенную надежность.',
        image: 'photo/honda1.webp'
    },
    'ducati': {
        name: 'Ducati Panigale V4',
        category: 'motorcycles',
        price: 2150000.00,
        description: 'Ducati Panigale V4 - это итальянский супербайк с гоночной ДНК.',
        image: 'photo/ducati1.jpg'
    },
    'suzuki': {
        name: 'Suzuki GSX-R750',
        category: 'motorcycles',
        price: 950000.00,
        description: 'Suzuki GSX-R750 - это сбалансированный спортбайк.',
        image: 'photo/gsx-r1.jpg'
    },
    'helmet': {
        name: 'Шлем AGV Pista GP RR E2206',
        category: 'equipment',
        price: 85000.00,
        description: 'Карбоновый шлем премиум-класса AGV Pista GP RR E2206 - это шлем, разработанный в тесном сотрудничестве с гонщиками MotoGP.',
        image: 'photo/helmet.webp'
    },
    'jacket': {
        name: 'Куртка Dainese Carro Armato',
        category: 'equipment',
        price: 45000.00,
        description: 'Кожаная куртка Dainese Carro Armato с защитой Level 2.',
        image: 'photo/jacket-dainese.webp'
    },
    'gloves': {
        name: 'Перчатки Alpinestars GP Pro R3',
        category: 'equipment',
        price: 12500.00,
        description: 'Карбоновые перчатки Alpinestars GP Pro R3 для трековых гонок.',
        image: 'photo/gloves-alpinestars.jpg'
    },
    'boots': {
        name: 'Ботинки TCX RT-Race',
        category: 'equipment',
        price: 28000.00,
        description: 'Спортивные ботинки TCX RT-Race для трековых гонок.',
        image: 'photo/boots-tcx.jpg'
    },
    'brake-disc': {
        name: 'Тормозной диск Brembo',
        category: 'parts',
        price: 15800.00,
        description: 'Передний тормозной диск Brembo плавающего типа для спортивных мотоциклов.',
        image: 'photo/brake-disc-brembo.webp'
    },
    'chain': {
        name: 'Цепь DID 525 ZVM-X',
        category: 'parts',
        price: 8900.00,
        description: 'Спортивная цепь DID 525 ZVM-X с золотым покрытием.',
        image: 'photo/chain-did.webp'
    },
    'tire': {
        name: 'Шина Pirelli Diablo Supercorsa SP',
        category: 'parts',
        price: 12500.00,
        description: 'Трековая резина Pirelli Diablo Supercorsa SP с технологией Smart App.',
        image: 'photo/tire-pirelli.webp'
    },
    'exhaust': {
        name: 'Глушитель Akrapovic Slip-On',
        category: 'parts',
        price: 67000.00,
        description: 'Титановая гоночная выхлопная система Akrapovic Slip-On.',
        image: 'photo/exhaust-akrapovic.webp'
    },
    'phone-mount': {
        name: 'Держатель Quad Lock',
        category: 'accessories',
        price: 4500.00,
        description: 'Вибростойкий держатель для смартфона Quad Lock с системой виброизоляции.',
        image: 'photo/phone-mount-quadlock.webp'
    },
    'tank-bag': {
        name: 'Багажник SW-MOTECH',
        category: 'accessories',
        price: 7800.00,
        description: 'Магнитный танк-бэг SW-MOTECH на бак мотоцикла.',
        image: 'photo/tank-bag-sw-motech.webp'
    },
    'cover': {
        name: 'Чехол Oxford Aqua',
        category: 'accessories',
        price: 3200.00,
        description: 'Водонепроницаемый чехол Oxford Aqua для мотоцикла.',
        image: 'photo/cover-oxford.webp'
    },
    'alarm': {
        name: 'Сигнализация Scorpio iL900',
        category: 'accessories',
        price: 15000.00,
        description: 'Беспроводная сигнализация Scorpio iL900 с иммобилайзером.',
        image: 'photo/alarm-scorpio.webp'
    }
};

async function initializeDatabase() {
    console.log('🔄 Начинаю инициализацию базы данных...');
    const client = await db.pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Создание таблиц
        console.log('\n1. Создаю таблицы...');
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

        // 2. Добавление категорий
        console.log('\n2. Добавляю категории...');
        const categories = [
            { name: 'Мотоциклы', slug: 'motorcycles' },
            { name: 'Экипировка', slug: 'equipment' },
            { name: 'Запчасти', slug: 'parts' },
            { name: 'Аксессуары', slug: 'accessories' }
        ];

        for (const cat of categories) {
            await client.query(
                `INSERT INTO categories (name, slug) VALUES ($1, $2) 
                 ON CONFLICT (slug) DO NOTHING`,
                [cat.name, cat.slug]
            );
        }
        console.log(`✅ Добавлено ${categories.length} категорий.`);

        // 3. Добавление товаров
        console.log('\n3. Добавляю товары...');
        
        // Получаем ID категорий
        const categoriesResult = await client.query('SELECT id, slug FROM categories');
        const categoryMap = {};
        categoriesResult.rows.forEach(cat => {
            categoryMap[cat.slug] = cat.id;
        });

        // Преобразуем PRODUCTS_DATA в массив для вставки
        const productsToInsert = Object.entries(PRODUCTS_DATA).map(([slug, product]) => ({
            name: product.name,
            slug: slug,
            price: product.price,
            category_id: categoryMap[product.category],
            image_url: product.image,
            description: product.description
        }));

        let insertedCount = 0;
        for (const product of productsToInsert) {
            try {
                await client.query(`
                    INSERT INTO products (name, slug, price, category_id, image_url, description, in_stock)
                    VALUES ($1, $2, $3, $4, $5, $6, true)
                    ON CONFLICT (slug) DO UPDATE SET
                        name = EXCLUDED.name,
                        price = EXCLUDED.price,
                        category_id = EXCLUDED.category_id,
                        image_url = EXCLUDED.image_url,
                        description = EXCLUDED.description
                `, [
                    product.name,
                    product.slug,
                    product.price,
                    product.category_id,
                    product.image_url,
                    product.description
                ]);
                insertedCount++;
            } catch (err) {
                console.error(`   Ошибка при добавлении ${product.name}:`, err.message);
            }
        }
        console.log(`✅ Добавлено товаров: ${insertedCount} из ${productsToInsert.length}`);

        // 4. Добавляем тестового пользователя
        console.log('\n4. Добавляю тестового пользователя...');
        await client.query(`
            INSERT INTO users (email, password_hash, first_name, last_name) 
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO NOTHING`,
            [
                'test@example.com',
                '$2a$10$TestHashForRenderDeployment1234567890',
                'Test',
                'User'
            ]
        );
        console.log('✅ Тестовый пользователь добавлен.');

        await client.query('COMMIT');
        console.log('\n🎉 Инициализация базы данных успешно завершена!');
        console.log(`📊 Итого: ${categories.length} категорий, ${insertedCount} товаров`);

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Ошибка при инициализации базы данных:', error.message);
        throw error;
    } finally {
        client.release();
    }
}

// Запускаем инициализацию
if (require.main === module) {
    initializeDatabase()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
}

module.exports = initializeDatabase;
