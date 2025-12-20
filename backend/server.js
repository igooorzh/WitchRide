const express = require('express');
const cors = require('cors');

const app = express();

// CORS
app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Логирование всех запросов
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// Вывод переменных окружения при старте
console.log('='.repeat(60));
console.log('🚀 WITCHRIDE API SERVER STARTING');
console.log('='.repeat(60));
console.log('Environment variables check:');
console.log('- DB_HOST:', process.env.DB_HOST ? '✅ SET' : '❌ NOT SET');
console.log('- DB_USER:', process.env.DB_USER ? '✅ SET' : '❌ NOT SET');
console.log('- DB_NAME:', process.env.DB_NAME ? '✅ SET' : '❌ NOT SET');
console.log('- DB_PORT:', process.env.DB_PORT || '5432 (default)');
console.log('- DB_SSL:', process.env.DB_SSL || 'NOT SET');
console.log('- JWT_SECRET:', process.env.JWT_SECRET ? '✅ SET' : '❌ NOT SET');
console.log('- PORT:', process.env.PORT || '3000 (default)');
console.log('='.repeat(60));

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

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    message: 'WitchRide API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'WitchRide API Server',
    version: '1.0.0',
    status: 'running',
    endpoints: [
      '/api/health',
      '/api/auth/register',
      '/api/auth/login',
      '/api/products',
      '/api/cart'
    ]
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false,
    error: 'Route not found',
    path: req.originalUrl
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    success: false,
    error: 'Internal server error'
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server started on port ${PORT}`);
  console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️  Database: ${process.env.DB_HOST || 'localhost'}`);
  console.log('='.repeat(60));
  console.log('Available endpoints:');
  console.log(`   ✅ GET  http://localhost:${PORT}/api/health`);
  console.log(`   ✅ POST http://localhost:${PORT}/api/auth/register`);
  console.log(`   ✅ POST http://localhost:${PORT}/api/auth/login`);
  console.log(`   ✅ GET  http://localhost:${PORT}/api/products`);
  console.log(`   ✅ GET  http://localhost:${PORT}/api/cart`);
  console.log(`   ✅ POST http://localhost:${PORT}/api/cart/add`);
  console.log('='.repeat(60));
});
