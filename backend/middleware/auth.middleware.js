const jwt = require('jsonwebtoken');
const db = require('../database/config');

const authMiddleware = {
  verifyToken: async (req, res, next) => {
    try {
      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1];
      
      if (!token) {
        return res.status(401).json({ 
          success: false,
          error: 'Access denied. No token provided.' 
        });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Получаем пользователя из базы данных
      const result = await db.query(
        'SELECT id, email, first_name, last_name, is_admin FROM users WHERE id = $1 AND is_active = true',
        [decoded.id]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ 
          success: false,
          error: 'User not found or inactive' 
        });
      }

      req.user = {
        id: decoded.id,
        email: decoded.email,
        isAdmin: decoded.is_admin,
        ...result.rows[0]
      };
      
      next();
    } catch (error) {
      console.error('Token verification error:', error.message);
      
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          success: false,
          error: 'Token expired. Please login again.' 
        });
      }
      
      return res.status(401).json({ 
        success: false,
        error: 'Invalid token' 
      });
    }
  },

  isAdmin: (req, res, next) => {
    if (!req.user || !req.user.is_admin) {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied. Admin only.' 
      });
    }
    next();
  },

  // Для защиты роутов, но с возможностью продолжения без пользователя
  optionalAuth: async (req, res, next) => {
    try {
      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1];
      
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const result = await db.query(
          'SELECT id, email, first_name, last_name, is_admin FROM users WHERE id = $1 AND is_active = true',
          [decoded.id]
        );

        if (result.rows.length > 0) {
          req.user = {
            id: decoded.id,
            email: decoded.email,
            isAdmin: decoded.is_admin,
            ...result.rows[0]
          };
        }
      }
      
      next();
    } catch (error) {
      // Пропускаем ошибки токена - пользователь просто не аутентифицирован
      next();
    }
  }
};

module.exports = authMiddleware;