const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Явно указываем путь к .env файлу
const envPath = path.join(__dirname, 'database', '.env');
dotenv.config({ path: envPath });

console.log('Loading environment from:', envPath);
console.log('Database config:', {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  passwordSet: !!process.env.DB_PASSWORD
});

const app = express();

// CORS настройка
app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Логирование всех запросов
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// Импорт маршрутов
const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/product.routes');
const cartRoutes = require('./routes/cart.routes');
const orderRoutes = require('./routes/order.routes');
const categoryRoutes = require('./routes/category.routes');

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/categories', categoryRoutes);

// Маршрут для проверки гостевой корзины
app.get('/api/guest-cart/status', (req, res) => {
  res.json({
    success: true,
    requiresAuth: true,
    message: 'Для работы с корзиной требуется авторизация'
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    message: 'WitchRide API is running',
    timestamp: new Date().toISOString()
  });
});

// 404 для API
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ 
      success: false,
      error: 'API endpoint not found',
      path: req.path
    });
  }
  
  res.status(404).json({ 
    success: false,
    error: 'Route not found',
    path: req.path
  });
});

// Основной обработчик ошибок
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    success: false,
    error: 'Internal server error'
  });
});

// Запуск сервера
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log(`WITCHRIDE API SERVER запущен на порту ${PORT}`);
  console.log('='.repeat(60));
  console.log('Доступные эндпоинты:');
  console.log(`   ✅ GET  http://localhost:${PORT}/api/health`);
  console.log(`   ✅ POST http://localhost:${PORT}/api/auth/register`);
  console.log(`   ✅ POST http://localhost:${PORT}/api/auth/login`);
  console.log(`   ✅ GET  http://localhost:${PORT}/api/products`);
  console.log(`   ✅ GET  http://localhost:${PORT}/api/cart`);
  console.log(`   ✅ POST http://localhost:${PORT}/api/cart/add`);
  console.log('='.repeat(60));
});