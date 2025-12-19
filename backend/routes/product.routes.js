const express = require('express');
const router = express.Router();
const db = require('../database/config'); // Изменено с '../config'

// Получить все товары
router.get('/', async (req, res) => {
  try {
    console.log('GET /products - получение всех товаров');
    
    const result = await db.query(`
      SELECT id, name, slug, price, image_url as image, category_id as "categoryId",
             in_stock as "inStock", description, brand, stock_quantity as "stockQuantity"
      FROM products
      ORDER BY created_at DESC
    `);
    
    console.log(`Найдено ${result.rows.length} товаров`);
    
    res.json({
      success: true,
      products: result.rows
    });
    
  } catch (error) {
    console.error('Ошибка при получении товаров:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Не удалось получить товары' 
    });
  }
});

// Получить товар по slug или ID
router.get('/:identifier', async (req, res) => {
  const { identifier } = req.params;
  
  console.log('GET /products/:identifier - поиск товара:', identifier);
  
  try {
    const result = await db.query(`
      SELECT id, name, slug, price, image_url as image, category_id as "categoryId",
             in_stock as "inStock", description, brand, stock_quantity as "stockQuantity"
      FROM products 
      WHERE slug = $1 OR id::text = $1 OR LOWER(name) LIKE LOWER($2)
      LIMIT 1
    `, [identifier, `%${identifier}%`]);
    
    if (result.rows.length === 0) {
      console.log('Товар не найден:', identifier);
      return res.status(404).json({ 
        success: false, 
        error: 'Товар не найден' 
      });
    }
    
    const product = result.rows[0];
    console.log('Товар найден:', { id: product.id, name: product.name });
    
    res.json({
      success: true,
      product: product
    });
    
  } catch (error) {
    console.error('Ошибка при получении товара:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Не удалось получить товар' 
    });
  }
});

module.exports = router;