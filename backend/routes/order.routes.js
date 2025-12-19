const express = require('express');
const router = express.Router();
const db = require('../database/config'); 
const authMiddleware = require('../middleware/auth.middleware');

router.post('/', authMiddleware.verifyToken, async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const userId = req.user.id;
    const { shippingAddress, paymentMethod } = req.body;

    const cartResult = await client.query(
      `SELECT c.product_id, c.quantity, p.name, p.price
       FROM cart c
       LEFT JOIN products p ON c.product_id = p.id
       WHERE c.user_id = $1`,
      [userId]
    );

    if (cartResult.rows.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    let totalAmount = 0;
    const orderItems = [];
    
    for (const item of cartResult.rows) {
      const subtotal = parseFloat(item.price) * item.quantity;
      totalAmount += subtotal;
      
      orderItems.push({
        productId: item.product_id,
        productName: item.name,
        productPrice: parseFloat(item.price),
        quantity: item.quantity
      });
    }

    const orderNumber = `WR${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const orderResult = await client.query(
      `INSERT INTO orders (order_number, user_id, total_amount, shipping_address, payment_method)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [orderNumber, userId, totalAmount, shippingAddress, paymentMethod]
    );

    const orderId = orderResult.rows[0].id;

    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, product_price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [orderId, item.productId, item.productName, item.productPrice, item.quantity]
      );

      await client.query(
        `UPDATE products 
         SET stock_quantity = stock_quantity - $1
         WHERE id = $2`,
        [item.quantity, item.productId]
      );
    }

    await client.query('DELETE FROM cart WHERE user_id = $1', [userId]);

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Order created successfully',
      order: {
        id: orderId,
        orderNumber,
        totalAmount
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  } finally {
    client.release();
  }
});

router.get('/', authMiddleware.verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await db.query(
      `SELECT o.*, 
              COUNT(oi.id) as item_count
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.user_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [userId]
    );

    const orders = result.rows.map(order => ({
      id: order.id,
      orderNumber: order.order_number,
      totalAmount: parseFloat(order.total_amount),
      status: order.status,
      itemCount: parseInt(order.item_count),
      createdAt: order.created_at
    }));

    res.json({ orders });

  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

module.exports = router;