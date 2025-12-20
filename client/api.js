// api.js - API клиент для WitchRide (только авторизованные пользователи)
const API_BASE_URL = 'https://witchride.onrender.com/api';

class WitchRideAPI {
  constructor() {
    this.token = localStorage.getItem('token');
    this.user = JSON.parse(localStorage.getItem('user') || 'null');
    console.log('API initialized. User:', this.user ? 'Authenticated' : 'Guest');
  }

  // Базовый метод для запросов
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    console.log(`Making ${options.method || 'GET'} request to: ${url}`, options.body ? JSON.parse(options.body) : '');
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    try {
      const response = await fetch(url, {
        ...options,
        headers,
        mode: 'cors',
        credentials: 'same-origin'
      });
      
      console.log(`Response status: ${response.status} ${response.statusText}`);
      
      // Проверяем, есть ли тело ответа
      const contentType = response.headers.get('content-type');
      let data;
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        console.warn('Response is not JSON:', text);
        data = { success: false, error: 'Invalid response format' };
      }
      
      console.log('Response data:', data);
      
      if (!response.ok) {
        // Если 401, токен устарел
        if (response.status === 401) {
          this.logout();
          throw new Error('Токен устарел. Пожалуйста, войдите заново.');
        }
        throw new Error(data.error || `HTTP ${response.status}: ${response.statusText}`);
      }
      
      return data;
      
    } catch (error) {
      console.error('API request failed:', error);
      
      let userMessage = error.message;
      
      if (error.message.includes('Failed to fetch')) {
        userMessage = 'Не удалось подключиться к серверу! Проверьте что сервер запущен.';
      } else if (error.message.includes('401')) {
        userMessage = 'Требуется авторизация. Пожалуйста, войдите в систему.';
      } else if (error.message.includes('500')) {
        userMessage = 'Ошибка сервера. Попробуйте позже.';
      } else if (error.message.includes('NetworkError')) {
        userMessage = 'Проблемы с сетью. Проверьте подключение к интернету.';
      }
      
      if (typeof showNotification === 'function') {
        showNotification(userMessage, 'error');
      } else {
        alert(userMessage);
      }
      
      throw error;
    }
  }

  // ==================== АУТЕНТИФИКАЦИЯ ====================

  async register(userData) {
    console.log('Registering user:', userData);
    
    try {
      const data = await this.request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData)
      });
      
      if (data.success && data.token) {
        this.token = data.token;
        this.user = data.user;
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        console.log('Registration successful. Token saved.');
        
        if (typeof showNotification === 'function') {
          showNotification('Регистрация успешна!', 'success');
        }
        
        // Обновляем UI
        updateAuthUI();
        
        // Перенаправляем на сохраненный URL или на главную
        const redirectUrl = sessionStorage.getItem('redirectAfterLogin') || 'index.html';
        sessionStorage.removeItem('redirectAfterLogin');
        
        setTimeout(() => {
          window.location.href = redirectUrl;
        }, 1500);
      } else {
        // Очищаем форму при неудачной регистрации
        if (document.getElementById('registerForm')) {
          document.getElementById('registerForm').reset();
        }
      }
      
      return data;
      
    } catch (error) {
      console.error('Registration failed:', error);
      
      // Очищаем форму при ошибке
      if (document.getElementById('registerForm')) {
        document.getElementById('registerForm').reset();
      }
      
      throw error;
    }
  }

  async login(credentials) {
    console.log('Logging in:', credentials.email);
    
    try {
      const data = await this.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
      });
      
      if (data.success && data.token) {
        this.token = data.token;
        this.user = data.user;
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        console.log('Login successful. Token saved.');
        
        // Успешный вход - очищаем форму и показываем уведомление
        if (typeof showNotification === 'function') {
          showNotification('Вход выполнен успешно!', 'success');
        }
        
        // Обновляем UI
        updateAuthUI();
        
        // Перенаправляем на сохраненный URL или на главную
        const redirectUrl = sessionStorage.getItem('redirectAfterLogin') || 'index.html';
        const pendingProduct = localStorage.getItem('pending_add_product');
        
        // Очищаем сохраненные данные
        sessionStorage.removeItem('redirectAfterLogin');
        
        setTimeout(() => {
          if (pendingProduct) {
            // Если был товар в ожидании, возвращаем в каталог
            localStorage.removeItem('pending_add_product');
            window.location.href = 'catalog.html';
          } else {
            window.location.href = redirectUrl;
          }
        }, 1500);
      } else {
        // Очищаем форму при неудачном входе
        if (document.getElementById('loginForm')) {
          document.getElementById('loginForm').reset();
        }
      }
      
      return data;
      
    } catch (error) {
      console.error('Login failed:', error);
      
      // Очищаем форму при ошибке
      if (document.getElementById('loginForm')) {
        document.getElementById('loginForm').reset();
      }
      
      throw error;
    }
  }

  logout() {
    console.log('🚪 Logging out');
    
    this.token = null;
    this.user = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    if (typeof showNotification === 'function') {
      showNotification('Вы вышли из системы', 'info');
    }
    
    // Обновляем UI
    updateAuthUI();
    
    // Перезагружаем страницу
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1000);
  }

  isAuthenticated() {
    return !!this.token && !!this.user;
  }

  getCurrentUser() {
    return this.user;
  }

  async getCurrentUserInfo() {
    if (!this.isAuthenticated()) {
      return { success: false, error: 'Not authenticated' };
    }
    
    try {
      const data = await this.request('/auth/me');
      if (data.success) {
        this.user = data.user;
        localStorage.setItem('user', JSON.stringify(data.user));
      }
      return data;
    } catch (error) {
      console.error('Get user info failed:', error);
      return { success: false, error: 'Not authenticated' };
    }
  }

  // ==================== КОРЗИНА (только для авторизованных) ====================

  async getCart() {
    if (!this.isAuthenticated()) {
      throw new Error('Для работы с корзины требуется авторизация');
    }
    
    try {
      const data = await this.request('/cart');
      return data;
    } catch (error) {
      console.error('Get cart failed:', error);
      throw error;
    }
  }

  async addToCart(productId, quantity = 1) {
    if (!this.isAuthenticated()) {
      throw new Error('Для добавления в корзину требуется авторизация');
    }
    
    console.log('Adding to cart:', { productId, quantity });
    
    try {
      const result = await this.request('/cart/add', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity })
      });
      
      return result;
    } catch (error) {
      console.error('Add to cart failed:', error);
      throw error;
    }
  }

  async updateCartItem(cartItemId, quantity) {
    if (!this.isAuthenticated()) {
      throw new Error('Для обновления корзины требуется авторизация');
    }
    
    try {
      const result = await this.request(`/cart/${cartItemId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity })
      });
      return result;
    } catch (error) {
      console.error('Update cart item failed:', error);
      throw error;
    }
  }

  async removeFromCart(cartItemId) {
    if (!this.isAuthenticated()) {
      throw new Error('Для удаления из корзины требуется авторизация');
    }
    
    try {
      const result = await this.request(`/cart/${cartItemId}`, {
        method: 'DELETE'
      });
      return result;
    } catch (error) {
      console.error('Remove from cart failed:', error);
      throw error;
    }
  }

  async clearCart() {
    if (!this.isAuthenticated()) {
      throw new Error('Для очистки корзины требуется авторизация');
    }
    
    try {
      const result = await this.request('/cart', {
        method: 'DELETE'
      });
      return result;
    } catch (error) {
      console.error('Clear cart failed:', error);
      throw error;
    }
  }

  // ==================== ТОВАРЫ ====================

  async getProducts() {
    try {
      return await this.request('/products');
    } catch (error) {
      console.error('Get products failed:', error);
      throw error;
    }
  }

  async getProduct(slug) {
    try {
      return await this.request(`/products/${slug}`);
    } catch (error) {
      console.error('Get product failed:', error);
      throw error;
    }
  }

  async getCategories() {
    try {
      return await this.request('/categories');
    } catch (error) {
      console.error('Get categories failed:', error);
      throw error;
    }
  }

  // ==================== ЗАКАЗЫ ====================

  async createOrder(orderData) {
    if (!this.isAuthenticated()) {
      throw new Error('Для создания заказа требуется авторизация');
    }
    
    try {
      return await this.request('/orders', {
        method: 'POST',
        body: JSON.stringify(orderData)
      });
    } catch (error) {
      console.error('Create order failed:', error);
      throw error;
    }
  }

  async getOrders() {
    if (!this.isAuthenticated()) {
      throw new Error('Для просмотра заказов требуется авторизация');
    }
    
    try {
      return await this.request('/orders');
    } catch (error) {
      console.error('Get orders failed:', error);
      throw error;
    }
  }
}

// Создаем глобальный экземпляр API
window.witchRideAPI = new WitchRideAPI();

// Глобальные функции
window.logoutUser = function() {
  window.witchRideAPI.logout();
};

window.updateCartCounter = updateCartCounter;

// Функция обновления UI авторизации
function updateAuthUI() {
  const api = window.witchRideAPI;
  const loginLink = document.getElementById('login-link');
  const logoutLink = document.getElementById('logout-link');
  
  console.log('Updating auth UI. Authenticated:', api.isAuthenticated());
  
  if (api.isAuthenticated()) {
    // Пользователь авторизован - показываем кнопку Выйти
    if (loginLink) loginLink.style.display = 'none';
    if (logoutLink) logoutLink.style.display = 'inline-block';
  } else {
    // Пользователь не авторизован - показываем кнопку Войти
    if (loginLink) loginLink.style.display = 'inline-block';
    if (logoutLink) logoutLink.style.display = 'none';
  }
}

// Обновление счетчика корзины
async function updateCartCounter() {
  const api = window.witchRideAPI;
  const cartCounters = document.querySelectorAll('.cart-count');
  
  if (!cartCounters.length) return;
  
  if (!api.isAuthenticated()) {
    // Для неавторизованных пользователей показываем 0
    cartCounters.forEach(counter => {
      counter.textContent = '0';
      counter.style.display = 'inline-flex';
    });
    return;
  }
  
  try {
    const cartData = await api.getCart();
    if (cartData.success) {
      const totalItems = cartData.itemCount || 0;
      
      cartCounters.forEach(counter => {
        counter.textContent = totalItems;
        counter.style.display = 'inline-flex';
        
        // Стили для счетчика
        counter.style.position = 'absolute';
        counter.style.top = '-5px';
        counter.style.right = '-5px';
        counter.style.background = 'var(--accent-color)';
        counter.style.color = 'white';
        counter.style.borderRadius = '50%';
        counter.style.width = '18px';
        counter.style.height = '18px';
        counter.style.fontSize = '11px';
        counter.style.fontWeight = 'bold';
        counter.style.justifyContent = 'center';
        counter.style.alignItems = 'center';
        counter.style.zIndex = '100';
      });
    }
  } catch (error) {
    console.error('Failed to update cart counter:', error);
    cartCounters.forEach(counter => {
      counter.textContent = '0';
      counter.style.display = 'inline-flex';
    });
  }
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
  console.log('Page loaded. Checking auth status...');
  
  const api = window.witchRideAPI;
  
  // Проверяем токен при загрузке
  if (api.token) {
    api.getCurrentUserInfo().catch(() => {
      console.log('Token invalid');
    });
  }
  
  // Обновляем UI
  updateAuthUI();
  
  // Обновляем счетчик корзины
  updateCartCounter();
  
  // Обновляем каждые 30 секунд
  setInterval(updateCartCounter, 30000);

});

