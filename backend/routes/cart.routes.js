const express = require('express');
const router = express.Router();
const db = require('../database/config');
const jwt = require('jsonwebtoken');

// Middleware для проверки авторизации
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  console.log('Auth check:', { 
    hasAuthHeader: !!authHeader,
    authHeader: authHeader ? authHeader.substring(0, 20) + '...' : 'none',
    path: req.path 
  });
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('No Bearer token found');
    return res.status(401).json({ 
      success: false, 
      error: 'Требуется авторизация' 
    });
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    // Проверяем JWT токен
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Проверяем существование пользователя
    const userResult = await db.query(
      'SELECT id, email FROM users WHERE id = $1 AND is_active = true',
      [decoded.id]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        error: 'Пользователь не найден' 
      });
    }
    
    req.userId = decoded.id;
    console.log('User authenticated:', { userId: req.userId, email: userResult.rows[0].email });
    
    next();
  } catch (error) {
    console.log('Token verification failed:', error.message);
    return res.status(401).json({ 
      success: false, 
      error: 'Недействительный токен' 
    });
  }
};

// Получить корзину пользователя 
router.get('/', authenticate, async (req, res) => {
  try {
    console.log('Получение корзины для пользователя ID:', req.userId);
    
    const result = await db.query(`
      SELECT ci.id, ci.quantity, ci.product_id,
             p.name, p.price, p.image_url as "image", p.in_stock as "inStock",
             (ci.quantity * p.price) as subtotal
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.user_id = $1
      ORDER BY ci.created_at DESC
    `, [req.userId]);
    
    const items = result.rows;
    const total = items.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    
    console.log(`Найдено ${items.length} товаров в корзине, общая сумма: ${total}`);
    
    res.json({
      success: true,
      items: items.map(item => ({
        id: item.id,
        quantity: item.quantity,
        productId: item.product_id,
        product: {
          id: item.product_id,
          name: item.name,
          price: parseFloat(item.price),
          image: item.image,
          inStock: item.inStock
        },
        subtotal: parseFloat(item.subtotal)
      })),
      total: total,
      itemCount: itemCount
    });
    
  } catch (error) {
    console.error('Ошибка при получении корзины:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Не удалось получить корзину' 
    });
  }
});

// Добавить товар в корзину 
router.post('/add', authenticate, async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  
  console.log('POST /cart/add:', { 
    productId, 
    quantity, 
    userId: req.userId,
    body: req.body 
  });
  
  if (!productId) {
    console.log('Product ID is missing');
    return res.status(400).json({ 
      success: false, 
      error: 'Не указан ID товара' 
    });
  }
  
  if (quantity <= 0) {
    console.log('Invalid quantity:', quantity);
    return res.status(400).json({ 
      success: false, 
      error: 'Некорректное количество' 
    });
  }
  
  try {
    // ПРОВЕРКА 1: Сначала пробуем найти товар по ID (если передан числовой ID)
    let productIdNum = parseInt(productId);
    let productQuery;
    let queryParams;
    
    if (!isNaN(productIdNum)) {
      // Если productId - число, ищем по ID
      productQuery = 'SELECT id, name, price, in_stock, image_url, slug FROM products WHERE id = $1';
      queryParams = [productIdNum];
      console.log('Поиск товара по ID:', productIdNum);
    } else {
      // Если productId - строка, ищем по slug или имени
      productQuery = 'SELECT id, name, price, in_stock, image_url, slug FROM products WHERE slug = $1 OR LOWER(name) LIKE LOWER($2) LIMIT 1';
      queryParams = [productId, `%${productId}%`];
      console.log('Поиск товара по slug/имени:', productId);
    }
    
    console.log('SQL Query:', productQuery, 'Params:', queryParams);
    
    const productCheck = await db.query(productQuery, queryParams);
    
    if (productCheck.rows.length === 0) {
      console.log('Товар не найден в БД:', productId);
      return res.status(404).json({ 
        success: false, 
        error: 'Товар не найден' 
      });
    }
    
    const product = productCheck.rows[0];
    console.log('Товар найден:', { 
      id: product.id, 
      name: product.name, 
      price: product.price,
      inStock: product.in_stock,
      slug: product.slug 
    });
    
    if (!product.in_stock) {
      console.log('Товар не в наличии:', product.id);
      return res.status(400).json({ 
        success: false, 
        error: 'Товар отсутствует на складе' 
      });
    }
    
    // Проверяем, есть ли уже такой товар в корзине
    console.log('Проверка существующего товара в корзине...');
    const existingItem = await db.query(
      'SELECT id, quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
      [req.userId, product.id]
    );
    
    let result;
    let actionType;
    let newQuantity;
    
    if (existingItem.rows.length > 0) {
      // Обновляем количество существующего товара
      newQuantity = existingItem.rows[0].quantity + quantity;
      console.log('📈 Обновление существующего товара в корзине:', {
        cartItemId: existingItem.rows[0].id,
        oldQuantity: existingItem.rows[0].quantity,
        newQuantity: newQuantity,
        productId: product.id
      });
      
      result = await db.query(
        'UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
        [newQuantity, existingItem.rows[0].id]
      );
      actionType = 'updated';
    } else {
      // Добавляем новый товар в корзину
      console.log('Добавление нового товара в корзину:', {
        userId: req.userId,
        productId: product.id,
        quantity: quantity
      });
      
      result = await db.query(
        `INSERT INTO cart_items (user_id, product_id, quantity) 
         VALUES ($1, $2, $3) RETURNING *`,
        [req.userId, product.id, quantity]
      );
      actionType = 'added';
      newQuantity = quantity;
    }
    
    console.log(`Товар успешно ${actionType === 'added' ? 'добавлен' : 'обновлен'}:`, {
      cartItem: result.rows[0],
      product: product.name,
      quantity: newQuantity
    });
    
    res.json({
      success: true,
      message: `Товар ${actionType === 'added' ? 'добавлен в корзину' : 'обновлен в корзине'}`,
      action: actionType,
      cartItem: result.rows[0],
      product: {
        id: product.id,
        name: product.name,
        price: parseFloat(product.price), // Исправляем цену
        inStock: product.in_stock,
        image: product.image_url,
        slug: product.slug
      }
    });
    
  } catch (error) {
    console.error('Ошибка при добавлении в корзину:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Не удалось добавить товар в корзину',
      details: error.message 
    });
  }
});

// Обновить количество товара в корзине
router.put('/:cartItemId', authenticate, async (req, res) => {
  const { cartItemId } = req.params;
  const { quantity } = req.body;
  
  console.log(`PUT /cart/${cartItemId}:`, { quantity, userId: req.userId });
  
  if (!quantity || quantity < 1) {
    console.log('Некорректное количество:', quantity);
    return res.status(400).json({ 
      success: false, 
      error: 'Некорректное количество' 
    });
  }
  
  try {
    const result = await db.query(
      'UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3 RETURNING *',
      [quantity, cartItemId, req.userId]
    );
    
    if (result.rows.length === 0) {
      console.log('Товар в корзине не найден:', cartItemId);
      return res.status(404).json({ 
        success: false, 
        error: 'Товар в корзине не найден' 
      });
    }
    
    console.log('Количество обновлено:', result.rows[0]);
    
    res.json({
      success: true,
      message: 'Количество обновлено',
      cartItem: result.rows[0]
    });
    
  } catch (error) {
    console.error('Ошибка при обновлении корзины:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Не удалось обновить корзину' 
    });
  }
});

// Удалить товар из корзины
router.delete('/:cartItemId', authenticate, async (req, res) => {
  const { cartItemId } = req.params;
  
  console.log(`DELETE /cart/${cartItemId}:`, { userId: req.userId });
  
  try {
    const result = await db.query(
      'DELETE FROM cart_items WHERE id = $1 AND user_id = $2 RETURNING *',
      [cartItemId, req.userId]
    );
    
    if (result.rows.length === 0) {
      console.log('Товар в корзине не найден:', cartItemId);
      return res.status(404).json({ 
        success: false, 
        error: 'Товар в корзине не найден' 
      });
    }
    
    console.log('Товар удален из корзины:', result.rows[0]);
    
    res.json({
      success: true,
      message: 'Товар удален из корзины'
    });
    
  } catch (error) {
    console.error('Ошибка при удалении из корзины:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Не удалось удалить товар из корзины' 
    });
  }
});

// Очистить корзину
router.delete('/', authenticate, async (req, res) => {
  console.log(`DELETE /cart (очистка корзины):`, { userId: req.userId });
  
  try {
    const result = await db.query(
      'DELETE FROM cart_items WHERE user_id = $1 RETURNING COUNT(*) as deleted_count',
      [req.userId]
    );
    
    const deletedCount = result.rows[0].deleted_count;
    console.log(`Корзина очищена, удалено ${deletedCount} товаров`);
    
    res.json({
      success: true,
      message: 'Корзина очищена',
      deletedCount: deletedCount
    });
    
  } catch (error) {
    console.error('Ошибка при очистке корзины:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Не удалось очистить корзину' 
    });
  }
});

module.exports = router;