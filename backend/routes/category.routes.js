const express = require('express');
const router = express.Router();
const db = require('../database/config');

router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT c.*, 
              COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON c.id = p.category_id
       GROUP BY c.id
       ORDER BY c.name`
    );

    const categories = result.rows.map(category => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      parentId: category.parent_id,
      productCount: parseInt(category.product_count),
      createdAt: category.created_at
    }));

    res.json({ categories });

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

module.exports = router;