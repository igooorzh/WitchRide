const db = require('./config');

async function seedDatabase() {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    console.log('Seeding database with all products...');

    // 1. Создание категорий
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
      console.log(`✅ Category: ${cat.name}`);
    }

    // 2. Получаем ID категорий
    const categoryResult = await client.query('SELECT id, slug FROM categories');
    const categoryMap = {};
    categoryResult.rows.forEach(row => {
      categoryMap[row.slug] = row.id;
    });

    // 3. Все товары из PRODUCTS_DATA
    const products = [
      // Мотоциклы
      {
        name: 'Yamaha YZF-R1',
        slug: 'yamaha',
        price: 1250000.00,
        category_id: categoryMap['motorcycles'],
        image_url: 'photo/yamaha1.jpg',
        description: 'Легендарный спортивный мотоцикл Yamaha YZF-R1'
      },
      {
        name: 'Harley-Davidson Street Glide',
        slug: 'harley',
        price: 1890000.00,
        category_id: categoryMap['motorcycles'],
        image_url: 'photo/harley1.jpg',
        description: 'Легендарный круизер Harley-Davidson Street Glide'
      },
      {
        name: 'Kawasaki Ninja 650',
        slug: 'kawasaki',
        price: 850000.00,
        category_id: categoryMap['motorcycles'],
        image_url: 'photo/kawa1.jpg',
        description: 'Kawasaki Ninja 650 - идеальный спортбайк для города и загородных поездок'
      },
      {
        name: 'Honda CBR1000RR',
        slug: 'honda',
        price: 1350000.00,
        category_id: categoryMap['motorcycles'],
        image_url: 'photo/honda1.webp',
        description: 'Honda CBR1000RR - легендарный спортбайк'
      },
      {
        name: 'Ducati Panigale V4',
        slug: 'ducati',
        price: 2150000.00,
        category_id: categoryMap['motorcycles'],
        image_url: 'photo/ducati1.jpg',
        description: 'Итальянский супербайк Ducati Panigale V4 с гоночной ДНК'
      },
      {
        name: 'Suzuki GSX-R750',
        slug: 'suzuki',
        price: 950000.00,
        category_id: categoryMap['motorcycles'],
        image_url: 'photo/gsx-r1.jpg',
        description: 'Suzuki GSX-R750 - сбалансированный спортбайк'
      },
      
      // Экипировка
      {
        name: 'Шлем AGV Pista GP RR E2206',
        slug: 'helmet',
        price: 85000.00,
        category_id: categoryMap['equipment'],
        image_url: 'photo/helmet.webp',
        description: 'Карбоновый шлем премиум-класса AGV Pista GP RR E2206'
      },
      {
        name: 'Куртка Dainese Carro Armato',
        slug: 'jacket',
        price: 45000.00,
        category_id: categoryMap['equipment'],
        image_url: 'photo/jacket-dainese.webp',
        description: 'Кожаная куртка Dainese Carro Armato с защитой Level 2'
      },
      {
        name: 'Перчатки Alpinestars GP Pro R3',
        slug: 'gloves',
        price: 12500.00,
        category_id: categoryMap['equipment'],
        image_url: 'photo/gloves-alpinestars.jpg',
        description: 'Карбоновые перчатки Alpinestars GP Pro R3 для трековых гонок'
      },
      {
        name: 'Ботинки TCX RT-Race',
        slug: 'boots',
        price: 28000.00,
        category_id: categoryMap['equipment'],
        image_url: 'photo/boots-tcx.jpg',
        description: 'Спортивные ботинки TCX RT-Race для трековых гонок'
      },
      
      // Запчасти
      {
        name: 'Тормозной диск Brembo',
        slug: 'brake-disc',
        price: 15800.00,
        category_id: categoryMap['parts'],
        image_url: 'photo/brake-disc-brembo.webp',
        description: 'Передний тормозной диск Brembo плавающего типа'
      },
      {
        name: 'Цепь DID 525 ZVM-X',
        slug: 'chain',
        price: 8900.00,
        category_id: categoryMap['parts'],
        image_url: 'photo/chain-did.webp',
        description: 'Спортивная цепь DID 525 ZVM-X с золотым покрытием'
      },
      {
        name: 'Шина Pirelli Diablo Supercorsa SP',
        slug: 'tire',
        price: 12500.00,
        category_id: categoryMap['parts'],
        image_url: 'photo/tire-pirelli.webp',
        description: 'Трековая резина Pirelli Diablo Supercorsa SP'
      },
      {
        name: 'Глушитель Akrapovic Slip-On',
        slug: 'exhaust',
        price: 67000.00,
        category_id: categoryMap['parts'],
        image_url: 'photo/exhaust-akrapovic.webp',
        description: 'Титановая гоночная выхлопная система Akrapovic Slip-On'
      },
      
      // Аксессуары
      {
        name: 'Держатель Quad Lock',
        slug: 'phone-mount',
        price: 4500.00,
        category_id: categoryMap['accessories'],
        image_url: 'photo/phone-mount-quadlock.webp',
        description: 'Вибростойкий держатель для смартфона Quad Lock'
      },
      {
        name: 'Багажник SW-MOTECH',
        slug: 'tank-bag',
        price: 7800.00,
        category_id: categoryMap['accessories'],
        image_url: 'photo/tank-bag-sw-motech.webp',
        description: 'Магнитный танк-бэг SW-MOTECH на бак мотоцикла'
      },
      {
        name: 'Чехол Oxford Aqua',
        slug: 'cover',
        price: 3200.00,
        category_id: categoryMap['accessories'],
        image_url: 'photo/cover-oxford.webp',
        description: 'Водонепроницаемый чехол Oxford Aqua для мотоцикла'
      },
      {
        name: 'Сигнализация Scorpio iL900',
        slug: 'alarm',
        price: 15000.00,
        category_id: categoryMap['accessories'],
        image_url: 'photo/alarm-scorpio.webp',
        description: 'Беспроводная сигнализация Scorpio iL900 с иммобилайзером'
      }
    ];

    for (const product of products) {
      await client.query(
        `INSERT INTO products (name, slug, price, category_id, image_url, description, in_stock) 
         VALUES ($1, $2, $3, $4, $5, $6, true)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           price = EXCLUDED.price,
           category_id = EXCLUDED.category_id,
           image_url = EXCLUDED.image_url,
           description = EXCLUDED.description`,
        [
          product.name, 
          product.slug, 
          product.price, 
          product.category_id,
          product.image_url,
          product.description
        ]
      );
      console.log(`Product: ${product.name} - ${product.price}`);
    }

    // 4. Тестовый пользователь
    await client.query(
      `INSERT INTO users (email, password_hash, first_name, last_name) 
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      ['user@example.com', '$2a$10$TestPasswordHashForTesting', 'Иван', 'Иванов']
    );
    console.log('Test user: user@example.com');

    // 5. Второй тестовый пользователь
    await client.query(
      `INSERT INTO users (email, password_hash, first_name, last_name) 
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      ['user2@example.com', '$2a$10$TestPasswordHashForTesting2', 'Петр', 'Петров']
    );
    console.log('Test user 2: user2@example.com');

    await client.query('COMMIT');
    console.log('Database seeding completed!');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Seeding error:', error.message);
  } finally {
    client.release();
  }
}

seedDatabase().then(() => {
  console.log('Seeding finished');
  process.exit(0);
}).catch(err => {
  console.error('Failed:', err);
  process.exit(1);
});