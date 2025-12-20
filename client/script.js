// script.js - Основной файл JavaScript для WitchRide Shop

// Глобальные переменные
let isInitialized = false;
let productsMap = {}; // Карта соответствия ключей товаров и их реальных ID из БД

// ==================== ИНИЦИАЛИЗАЦИЯ ====================

document.addEventListener('DOMContentLoaded', function() {
  if (isInitialized) return;
  isInitialized = true;
  
  console.log('🚀 WitchRide script initialized');
  
  // Сохраняем текущий URL для перенаправления после входа
  if (!window.location.pathname.includes('login.html') && 
      !window.location.pathname.includes('register.html')) {
    sessionStorage.setItem('redirectAfterLogin', window.location.href);
  }
  
  // Проверяем параметры URL для фильтров каталога
  const urlParams = new URLSearchParams(window.location.search);
  const categoryParam = urlParams.get('category');
  
  // Инициализируем карту товаров асинхронно
  if (window.PRODUCTS_DATA) {
    setTimeout(() => loadProductsMap(), 100);
  }
  
  // Если есть параметр категории, активируем соответствующий фильтр
  if (categoryParam && document.querySelector('.category-tabs')) {
    setTimeout(() => {
      activateCategoryTab(categoryParam);
    }, 100);
  }
  
  initializeCategoryTabs();
  initializeAddToCartButtons();
  initializePagination();
  
  // Если на странице товара, создаем контент
  if (window.location.pathname.includes('product-') || 
      window.location.pathname.includes('products/')) {
    createProductPage();
  }
  
  // Если на странице корзины, загружаем данные
  if (window.location.pathname.includes('cart.html')) {
    loadCartPage();
  }
  
  // Плавное появление страницы
  setTimeout(() => {
    document.body.style.opacity = '1';
  }, 30);
});

// Функция для активации таба категории
function activateCategoryTab(categorySlug) {
  console.log('Активация категории из URL:', categorySlug);
  
  const tabButtons = document.querySelectorAll('.tab-btn');
  const productCards = document.querySelectorAll('.product-card');
  
  if (tabButtons.length === 0 || productCards.length === 0) return;
  
  // Находим кнопку с нужной категорией
  let targetTab = null;
  tabButtons.forEach(button => {
    const buttonCategory = button.getAttribute('data-category');
    if (buttonCategory === categorySlug) {
      targetTab = button;
    }
  });
  
  // Если не нашли точное совпадение, используем "Все товары"
  if (!targetTab && categorySlug) {
    targetTab = document.querySelector('.tab-btn[data-category="all"]');
  }
  
  if (targetTab) {
    // Активируем таб
    tabButtons.forEach(btn => btn.classList.remove('active'));
    targetTab.classList.add('active');
    
    // Фильтруем товары
    productCards.forEach(card => {
      if (categorySlug === 'all' || card.getAttribute('data-category') === categorySlug) {
        card.style.display = 'block';
      } else {
        card.style.display = 'none';
      }
    });
    
    // Обновляем пагинацию
    setTimeout(() => initializePagination(), 50);
  }
}

// Функция для обновления URL с категорией
function updateUrlWithCategory(category) {
  if (category === 'all') {
    // Если выбраны "Все товары", удаляем параметр category из URL
    if (window.history.pushState) {
      const newUrl = window.location.pathname;
      window.history.pushState({path: newUrl}, '', newUrl);
    }
  } else {
    // Добавляем параметр category в URL
    if (window.history.pushState) {
      const newUrl = `${window.location.pathname}?category=${category}`;
      window.history.pushState({path: newUrl}, '', newUrl);
    }
  }
}

// Загружаем карту соответствия ключей товаров и их ID
async function loadProductsMap() {
  try {
    const api = window.witchRideAPI;
    if (!api) {
      console.warn('API не инициализирован');
      return;
    }
    
    console.log('Загрузка карты товаров...');
    const productsData = await api.getProducts();
    
    if (productsData.success && productsData.products) {
      console.log(`Получено ${productsData.products.length} товаров из БД`);
      
      // Создаем карту: ключ из PRODUCTS_DATA -> ID из базы данных
      productsData.products.forEach(product => {
        // Ищем соответствие по названию товара
        const productKey = Object.keys(window.PRODUCTS_DATA).find(key => {
          const productData = window.PRODUCTS_DATA[key];
          if (!productData) return false;
          
          const productName = productData.name.toLowerCase();
          const dbName = product.name.toLowerCase();
          
          // Проверяем несколько вариантов сопоставления
          return dbName.includes(productName) || 
                 productName.includes(dbName) ||
                 product.slug && product.slug.includes(key.toLowerCase().replace(/ /g, '-'));
        });
        
        if (productKey) {
          productsMap[productKey] = {
            id: product.id,
            name: product.name,
            slug: product.slug
          };
          console.log(`Сопоставлено: ${productKey} -> ID ${product.id} ("${product.name}")`);
        } else {
          console.log(`Не найдено соответствие для товара: ${product.name} (ID: ${product.id})`);
        }
      });
      
      console.log('Карта товаров загружена:', Object.keys(productsMap).length, 'сопоставлений');
    } else {
      console.warn('Не удалось загрузить товары:', productsData);
    }
  } catch (error) {
    console.warn('Не удалось загрузить карту товаров:', error.message);
    console.log('Будет использоваться прямое сопоставление');
  }
}

// Получаем ID товара для добавления в корзину
function getProductIdForCart(productKey) {
  console.log('Получение ID для ключа товара:', productKey);
  
  // Сначала пробуем получить из карты
  if (productsMap[productKey]) {
    const productInfo = productsMap[productKey];
    console.log(`Найден ID в карте: ${productKey} -> ${productInfo.id} (${productInfo.name})`);
    return productInfo.id;
  }
  
  // Если нет в карте, возвращаем ключ для поиска по slug/имени
  console.log(`Ключ ${productKey} не найден в карте, будет использован для поиска`);
  return productKey;
}

// ==================== КОРЗИНА (только авторизованные) ====================

async function loadCartPage() {
  console.log('Загрузка страницы корзины...');
  const api = window.witchRideAPI;
  const cartContainer = document.querySelector('.cart-items');
  const summaryContainer = document.querySelector('.cart-summary');
  
  if (!cartContainer) {
    console.log('Контейнер корзины не найден');
    return;
  }
  
  // Проверяем авторизацию
  if (!api || !api.isAuthenticated()) {
    console.log('Пользователь не авторизован, показываем форму входа');
    cartContainer.innerHTML = `
      <div class="empty-cart">
        <h3>Требуется авторизация</h3>
        <p>Для просмотра корзины необходимо войти в систему</p>
        <a href="login.html" class="btn">Войти</a>
        <a href="register.html" class="btn btn-secondary">Зарегистрироваться</a>
      </div>
    `;
    
    if (summaryContainer) {
      summaryContainer.innerHTML = `
        <h3>Итого</h3>
        <div class="summary-row">
          <span>Товары (0)</span>
          <span>0 ₽</span>
        </div>
        <div class="summary-row">
          <span>Доставка</span>
          <span>Бесплатно</span>
        </div>
        <div class="summary-total">
          <span>Общая сумма</span>
          <span>0 ₽</span>
        </div>
        <button class="btn btn-full" disabled>Оформить заказ</button>
        <a href="catalog.html" class="continue-shopping">Продолжить покупки</a>
      `;
    }
    return;
  }
  
  try {
    console.log('Загрузка данных корзины...');
    const cartData = await api.getCart();
    console.log('Данные корзины получены:', cartData);
    
    if (!cartData.success || !cartData.items || cartData.items.length === 0) {
      console.log('Корзина пуста');
      cartContainer.innerHTML = `
        <div class="empty-cart">
          <h3>Корзина пуста</h3>
          <p>Добавьте товары из каталога</p>
          <a href="catalog.html" class="btn">Перейти в каталог</a>
        </div>
      `;
      
      if (summaryContainer) {
        summaryContainer.innerHTML = `
          <h3>Итого</h3>
          <div class="summary-row">
            <span>Товары (0)</span>
            <span>0 ₽</span>
          </div>
          <div class="summary-row">
            <span>Доставка</span>
            <span>Бесплатно</span>
          </div>
          <div class="summary-total">
            <span>Общая сумма</span>
            <span>0 ₽</span>
          </div>
          <button class="btn btn-full" disabled>Оформить заказ</button>
          <a href="catalog.html" class="continue-shopping">Продолжить покупки</a>
        `;
      }
      return;
    }
    
    console.log(`В корзине ${cartData.items.length} товаров`);
    
    // Отображаем товары из корзины
    cartContainer.innerHTML = cartData.items.map(item => {
      const product = item.product;
      const imagePath = product.image || 'photo/logo.png';
      const price = parseFloat(item.subtotal) / item.quantity;
      
      return `
      <div class="cart-item" data-cart-item-id="${item.id}">
        <div class="cart-item-image">
          <img src="${imagePath}" alt="${product.name}" 
               onerror="this.onerror=null; this.src='photo/logo.png'">
        </div>
        <div class="cart-item-details">
          <h3>${product.name}</h3>
          <div class="cart-item-price">${formatPrice(price)} за шт.</div>
          ${!product.inStock ? '<div class="out-of-stock-badge">Нет в наличии</div>' : ''}
        </div>
        <div class="cart-item-controls">
          <div class="quantity-controls">
            <button class="quantity-btn" onclick="updateCartItemQuantity('${item.id}', ${item.quantity - 1})">-</button>
            <span class="quantity">${item.quantity}</span>
            <button class="quantity-btn" onclick="updateCartItemQuantity('${item.id}', ${item.quantity + 1})" ${!product.inStock ? 'disabled' : ''}>+</button>
          </div>
          <button class="remove-btn" onclick="removeCartItem('${item.id}')">Удалить</button>
        </div>
      </div>
      `;
    }).join('');
    
    if (summaryContainer) {
      const total = parseFloat(cartData.total);
      summaryContainer.innerHTML = `
        <h3>Итого</h3>
        <div class="summary-row">
          <span>Товары (${cartData.itemCount})</span>
          <span>${formatPrice(total)}</span>
        </div>
        <div class="summary-row">
          <span>Доставка</span>
          <span>Бесплатно</span>
        </div>
        <div class="summary-total">
          <span>Общая сумма</span>
          <span>${formatPrice(total)}</span>
        </div>
        <button class="btn btn-full" onclick="checkout()">Оформить заказ</button>
        <a href="catalog.html" class="continue-shopping">Продолжить покупки</a>
      `;
    }
    
  } catch (error) {
    console.error('Ошибка загрузки корзины:', error);
    
    cartContainer.innerHTML = `
      <div class="empty-cart">
        <h3>Ошибка загрузки корзины</h3>
        <p>${error.message}</p>
        <button class="btn" onclick="loadCartPage()">Попробовать снова</button>
      </div>
    `;
  }
}

// Функция для получения URL страницы товара по его данным
function getProductUrl(product) {
  // Если у товара есть slug из базы данных
  if (product.slug) {
    return `product-${product.slug}.html`;
  }
  
  // Если есть ID, ищем в productsMap
  if (product.id && productsMap) {
    const productKey = Object.keys(productsMap).find(key => 
      productsMap[key] && productsMap[key].id === product.id
    );
    if (productKey) {
      return `product-${productKey}.html`;
    }
  }
  
  // Ищем соответствие в PRODUCTS_DATA по имени
  if (window.PRODUCTS_DATA) {
    const productKey = Object.keys(window.PRODUCTS_DATA).find(key => {
      const productData = window.PRODUCTS_DATA[key];
      if (!productData) return false;
      
      const productName = productData.name.toLowerCase();
      const searchName = product.name.toLowerCase();
      
      // Проверяем несколько вариантов сопоставления
      return searchName.includes(productName) || 
             productName.includes(searchName) ||
             productData.name === product.name;
    });
    
    if (productKey) {
      return `product-${productKey}.html`;
    }
  }
  
  // Если ничего не нашли, возвращаем общую страницу каталога
  console.log('Не удалось найти страницу товара для:', product.name);
  return 'catalog.html';
}

// Сделаем функцию доступной глобально
window.getProductUrl = getProductUrl;

async function updateCartItemQuantity(cartItemId, newQuantity) {
  console.log('Обновление количества товара:', { cartItemId, newQuantity });
  const api = window.witchRideAPI;
  
  if (!api || !api.isAuthenticated()) {
    showNotification('Требуется авторизация', 'error');
    return;
  }
  
  if (newQuantity <= 0) {
    await removeCartItem(cartItemId);
    return;
  }
  
  try {
    const result = await api.updateCartItem(cartItemId, newQuantity);
    
    if (result.success) {
      showNotification('Корзина обновлена', 'success');
      
      // Обновляем страницу корзины
      if (window.location.pathname.includes('cart.html')) {
        loadCartPage();
      }
      
      // Обновляем счетчик
      updateCartCounter();
    }
  } catch (error) {
    console.error('Ошибка обновления товара:', error);
    showNotification(`Ошибка: ${error.message}`, 'error');
  }
}

async function removeCartItem(cartItemId) {
  console.log('Удаление товара из корзины:', cartItemId);
  const api = window.witchRideAPI;
  
  if (!api || !api.isAuthenticated()) {
    showNotification('Требуется авторизация', 'error');
    return;
  }
  
  try {
    const result = await api.removeFromCart(cartItemId);
    
    if (result.success) {
      showNotification('Товар удален из корзины', 'info');
      
      // Обновляем страницу корзины
      if (window.location.pathname.includes('cart.html')) {
        loadCartPage();
      }
      
      // Обновляем счетчик
      updateCartCounter();
    }
  } catch (error) {
    console.error('Ошибка удаления товара:', error);
    showNotification(`Ошибка: ${error.message}`, 'error');
  }
}

// ==================== ОБРАБОТКА ДОБАВЛЕНИЯ В КОРЗИНУ ====================

function initializeAddToCartButtons() {
  console.log('🔧 Инициализация кнопок добавления в корзину');
  
  // Обработчик для всех кнопок добавления в корзину
  document.addEventListener('click', async function(e) {
    // Находим ближайшую кнопку добавления в корзину
    const button = e.target.closest('.add-to-cart-btn') || 
                   e.target.closest('.add-to-cart-detail') ||
                   e.target.closest('.btn[data-product-id]');
    
    if (!button) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    const productKey = button.dataset.productId || button.dataset.productid;
    
    if (!productKey) {
      console.error('Не найден ID товара на кнопке:', button);
      showNotification('Ошибка: не указан идентификатор товара', 'error');
      return;
    }
    
    console.log('Нажата кнопка добавления в корзину:', { 
      productKey, 
      buttonClass: button.className,
      buttonText: button.textContent 
    });
    
    // Проверка авторизации
    const api = window.witchRideAPI;
    if (!api || !api.isAuthenticated()) {
      console.log('Пользователь не авторизован, перенаправляем на страницу входа');
      showNotification('Для добавления в корзину необходимо войти в систему', 'warning');
      
      // Сохраняем ID товара для добавления после авторизации
      localStorage.setItem('pending_add_product', productKey);
      
      // Сохраняем текущий URL для возврата после входа
      const currentUrl = window.location.href;
      sessionStorage.setItem('redirectAfterLogin', currentUrl);
      
      // Определяем правильный путь к login.html в зависимости от текущей страницы
      let loginPath = 'login.html';
      
      // Если мы на странице товара в папке products/, используем ../ для возврата на уровень выше
      if (window.location.pathname.includes('products/') || 
          window.location.pathname.includes('product-')) {
        loginPath = '../login.html';
      }
      
      // Перенаправляем на страницу входа
      setTimeout(() => {
        window.location.href = loginPath;
      }, 1000);
      return;
    }
    
    // Получаем ID товара для отправки в API
    const productId = getProductIdForCart(productKey);
    console.log(`Для ключа "${productKey}" будет использован ID: ${productId}`);
    
    // Добавляем в корзину
    try {
      console.log(`Вызов API addToCart с параметрами:`, { productId, quantity: 1 });
      const result = await api.addToCart(productId, 1);
      console.log('Ответ от API:', result);
      
      if (result.success) {
        console.log('Товар успешно добавлен в корзину');
        showNotification(`Товар добавлен в корзину!`, 'success');
        
        // Обновляем счетчик корзины
        updateCartCounter();
        
        // Если это страница корзины, перезагружаем ее
        if (window.location.pathname.includes('cart.html')) {
          setTimeout(() => loadCartPage(), 500);
        }
      } else {
        console.error('Ошибка от API:', result.error);
        showNotification(`${result.error || 'Не удалось добавить товар в корзину'}`, 'error');
      }
    } catch (error) {
      console.error('Ошибка при добавлении в корзину:', error);
      showNotification(`Ошибка: ${error.message}`, 'error');
    }
  });
}

// ==================== ФИЛЬТРЫ И ПАГИНАЦИЯ ====================

function initializeCategoryTabs() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  const productCards = document.querySelectorAll('.product-card');
  
  if (tabButtons.length === 0) return;
  
  console.log('Инициализация фильтров категорий:', tabButtons.length, 'кнопок');
  
  tabButtons.forEach(button => {
    button.addEventListener('click', function() {
      tabButtons.forEach(btn => btn.classList.remove('active'));
      this.classList.add('active');
      
      const category = this.getAttribute('data-category');
      console.log('Выбрана категория:', category);
      
      // Обновляем URL без перезагрузки страницы
      updateUrlWithCategory(category);
      
      // Сохраняем выбранную категорию для футера
      sessionStorage.setItem('selectedCategory', category);
      
      productCards.forEach(card => {
        if (category === 'all' || card.getAttribute('data-category') === category) {
          card.style.display = 'block';
        } else {
          card.style.display = 'none';
        }
      });
      
      setTimeout(() => initializePagination(), 50);
    });
  });
}

function initializePagination() {
  const paginationContainer = document.querySelector('.pagination');
  if (!paginationContainer) return;
  
  const productsPerPage = 9;
  const productCards = Array.from(document.querySelectorAll('.product-card')).filter(card => {
    const displayStyle = card.style.display;
    return displayStyle !== 'none' || window.getComputedStyle(card).display !== 'none';
  });
  
  const totalPages = Math.ceil(productCards.length / productsPerPage);
  
  if (totalPages <= 1) {
    paginationContainer.style.display = 'none';
    productCards.forEach(card => card.style.display = 'block');
    return;
  }
  
  paginationContainer.style.display = 'flex';
  
  let paginationHTML = '';
  for (let i = 1; i <= totalPages; i++) {
    paginationHTML += `<a href="#" data-page="${i}" class="${i === 1 ? 'active' : ''}">${i}</a>`;
  }
  
  paginationContainer.innerHTML = paginationHTML;
  
  paginationContainer.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      const page = parseInt(this.dataset.page);
      paginationContainer.querySelectorAll('a').forEach(a => a.classList.remove('active'));
      this.classList.add('active');
      showPage(page, productCards, productsPerPage);
    });
  });
  
  showPage(1, productCards, productsPerPage);
}

function showPage(pageNumber, productCards, productsPerPage) {
  productCards.forEach(card => card.style.display = 'none');
  const startIndex = (pageNumber - 1) * productsPerPage;
  const endIndex = startIndex + productsPerPage;
  
  for (let i = startIndex; i < endIndex && i < productCards.length; i++) {
    productCards[i].style.display = 'block';
  }
}

// ==================== СОЗДАНИЕ СТРАНИЦ ТОВАРОВ ====================

function createProductPage() {
  // Определяем имя файла страницы
  const path = window.location.pathname;
  const pageName = path.split('/').pop();
  
  let productKey = '';
  
  // Проверяем разные форматы URL
  if (pageName.includes('product-')) {
    productKey = pageName.replace('product-', '').replace('.html', '');
  } else if (path.includes('products/')) {
    productKey = pageName.replace('product-', '').replace('.html', '');
  }
  
  const product = window.PRODUCTS_DATA ? window.PRODUCTS_DATA[productKey] : null;
  
  console.log('Создание страницы товара:', { 
    pageName, 
    productKey, 
    path,
    productExists: !!product 
  });
  
  if (!product) {
    const productDetail = document.querySelector('.product-detail');
    if (productDetail) {
      productDetail.innerHTML = `
        <div style="text-align: center; padding: 50px; grid-column: 1 / -1;">
          <h3 style="color: var(--text-primary);">Товар не найден</h3>
          <p style="color: var(--text-secondary);">Извините, информация о товаре временно недоступна.</p>
          <a href="catalog.html" class="btn" style="margin-top: 20px;">Вернуться в каталог</a>
        </div>
      `;
    }
    return;
  }
  
  // Обновляем заголовок страницы
  document.title = `${product.name} - WitchRide`;
  
  // Обновляем хлебные крошки
  const breadcrumbs = document.querySelector('.breadcrumbs');
  if (breadcrumbs) {
    const isInProductsFolder = path.includes('products/');
    const homePath = isInProductsFolder ? '../index.html' : 'index.html';
    const catalogPath = isInProductsFolder ? '../catalog.html' : 'catalog.html';
    
    breadcrumbs.innerHTML = `
      <a href="${homePath}">Главная</a> > 
      <a href="${catalogPath}">Каталог</a> > 
      <span>${product.name}</span>
    `;
  }
  
  // Обновляем контент страницы
  const productDetail = document.querySelector('.product-detail');
  if (productDetail) {
    const isInProductsFolder = path.includes('products/');
    const imagePathPrefix = isInProductsFolder ? '../' : '';
    
    productDetail.innerHTML = `
      <div class="product-gallery-section">
        ${createProductGallery(product, imagePathPrefix)}
      </div>
      <div class="product-info">
        <h1>${product.name}</h1>
        <div class="product-price">${product.price}</div>
        <div class="product-description">
          <p>${product.description}</p>
        </div>
        <div class="specifications">
          <h3>Характеристики</h3>
          <ul class="spec-list">
            ${(product.specs || []).map(spec => `<li><i class="fas fa-bolt"></i> ${spec}</li>`).join('')}
          </ul>
        </div>
        <div class="features">
          <h3>Особенности</h3>
          <ul class="spec-list">
            ${(product.features || []).map(feature => `<li><i class="fas fa-check"></i> ${feature}</li>`).join('')}
          </ul>
        </div>
        <button class="btn add-to-cart-detail" data-product-id="${productKey}">
          Добавить в корзину
        </button>
      </div>
    `;
    
    // Инициализируем галерею после создания DOM
    setTimeout(() => initializeGallery(), 50);
    
    console.log('Страница товара создана:', product.name);
  }
}

// Функция для создания галереи товара
function createProductGallery(product, imagePathPrefix) {
  const images = product.images || [];
  
  let mainImageHTML = '';
  let thumbnailsHTML = '';
  
  if (images.length > 0) {
    // Главное изображение
    const firstImage = images[0];
    const firstImagePath = firstImage.startsWith('photo/') ? 
      imagePathPrefix + firstImage : 
      imagePathPrefix + 'photo/' + firstImage;
    
    mainImageHTML = `
      <div class="main-image-container">
        <img src="${firstImagePath}" 
             alt="${product.name}" 
             class="main-image"
             data-index="0"
             onerror="this.onerror=null; this.src='${imagePathPrefix}photo/logo.png'">
      </div>
    `;
    
    // Миниатюры
    images.forEach((imgSrc, index) => {
      const fullPath = imgSrc.startsWith('photo/') ? 
        imagePathPrefix + imgSrc : 
        imagePathPrefix + 'photo/' + imgSrc;
      
      thumbnailsHTML += `
        <div class="thumbnail-item ${index === 0 ? 'active' : ''}">
          <img src="${fullPath}" 
               alt="${product.name} ${index + 1}" 
               class="thumbnail-image"
               data-index="${index}"
               onerror="this.onerror=null; this.src='${imagePathPrefix}photo/logo.png'">
        </div>
      `;
    });
  } else {
    // Если нет изображений
    const defaultPath = imagePathPrefix + 'photo/logo.png';
    mainImageHTML = `
      <div class="main-image-container">
        <img src="${defaultPath}" alt="${product.name}" class="main-image" data-index="0">
      </div>
    `;
    thumbnailsHTML = `
      <div class="thumbnail-item active">
        <img src="${defaultPath}" alt="${product.name}" class="thumbnail-image" data-index="0">
      </div>
    `;
  }
  
  return `
    <div class="product-gallery">
      ${mainImageHTML}
      ${images.length > 1 ? `
        <div class="thumbnails-container">
          <div class="thumbnails">
            ${thumbnailsHTML}
          </div>
        </div>
      ` : ''}
    </div>
    
    <!-- Модальное окно для галереи -->
    <div class="gallery-modal" id="galleryModal">
      <span class="modal-close">&times;</span>
      <span class="modal-prev">&#10094;</span>
      <span class="modal-next">&#10095;</span>
      <div class="modal-content">
        <img class="modal-image" id="modalImage" src="" alt="">
      </div>
    </div>
  `;
}

// Функция инициализации галереи
function initializeGallery() {
  const mainImage = document.querySelector('.main-image');
  const thumbnailImages = document.querySelectorAll('.thumbnail-image');
  const thumbnailItems = document.querySelectorAll('.thumbnail-item');
  const modal = document.getElementById('galleryModal');
  const modalImg = document.getElementById('modalImage');
  const modalClose = document.querySelector('.modal-close');
  const modalPrev = document.querySelector('.modal-prev');
  const modalNext = document.querySelector('.modal-next');
  
  if (!mainImage || !modal) {
    console.log('Галерея не найдена на странице');
    return;
  }
  
  let currentImageIndex = 0;
  const productImages = [];
  
  // Собираем все изображения
  if (thumbnailImages.length > 0) {
    thumbnailImages.forEach(thumbnail => {
      productImages.push({
        src: thumbnail.src,
        alt: thumbnail.alt
      });
    });
  } else {
    productImages.push({
      src: mainImage.src,
      alt: mainImage.alt
    });
  }
  
  // Клик по главному изображению
  mainImage.addEventListener('click', () => {
    currentImageIndex = parseInt(mainImage.dataset.index) || 0;
    openModal();
  });
  
  // Клик по миниатюре
  thumbnailImages.forEach((thumbnail, index) => {
    thumbnail.addEventListener('click', () => {
      updateActiveImage(index);
    });
  });
  
  // Обновление активного изображения
  function updateActiveImage(index) {
    currentImageIndex = index;
    
    // Обновляем активную миниатюру
    thumbnailItems.forEach(item => item.classList.remove('active'));
    if (thumbnailItems[index]) {
      thumbnailItems[index].classList.add('active');
    }
    
    // Обновляем главное изображение
    mainImage.src = productImages[index].src;
    mainImage.alt = productImages[index].alt;
    mainImage.dataset.index = index;
  }
  
  // Открытие модального окна
  function openModal() {
    if (modal && modalImg && productImages[currentImageIndex]) {
      modalImg.src = productImages[currentImageIndex].src;
      modalImg.alt = productImages[currentImageIndex].alt;
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }
  
  // Закрытие модального окна
  function closeModal() {
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = 'auto';
    }
  }
  
  // Навигация по изображениям
  function showNextImage() {
    currentImageIndex = (currentImageIndex + 1) % productImages.length;
    updateModalImage();
  }
  
  function showPrevImage() {
    currentImageIndex = (currentImageIndex - 1 + productImages.length) % productImages.length;
    updateModalImage();
  }
  
  function updateModalImage() {
    if (modalImg && productImages[currentImageIndex]) {
      modalImg.src = productImages[currentImageIndex].src;
      modalImg.alt = productImages[currentImageIndex].alt;
      
      // Обновляем активное изображение вне модального окна
      updateActiveImage(currentImageIndex);
    }
  }
  
  // События для модального окна
  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }
  
  if (modalPrev) {
    modalPrev.addEventListener('click', (e) => {
      e.stopPropagation();
      showPrevImage();
    });
  }
  
  if (modalNext) {
    modalNext.addEventListener('click', (e) => {
      e.stopPropagation();
      showNextImage();
    });
  }
  
  // Закрытие по клику вне изображения
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });
  
  // Навигация с клавиатуры
  document.addEventListener('keydown', (e) => {
    if (!modal || !modal.classList.contains('active')) return;
    
    switch(e.key) {
      case 'Escape':
        closeModal();
        break;
      case 'ArrowLeft':
        showPrevImage();
        break;
      case 'ArrowRight':
        showNextImage();
        break;
    }
  });
}

// ==================== ОФОРМЛЕНИЕ ЗАКАЗА ====================

async function checkout() {
  console.log('Оформление заказа...');
  const api = window.witchRideAPI;
  
  if (!api || !api.isAuthenticated()) {
    showNotification('Для оформления заказа необходимо войти в систему', 'error');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1500);
    return;
  }
  
  try {
    const cartData = await api.getCart();
    
    if (!cartData.success || cartData.items.length === 0) {
      showNotification('Корзина пуста', 'error');
      return;
    }
  
    // Здесь можно добавить форму оформления заказа
    showNotification('Функция оформления заказа в разработке', 'info');
    
  } catch (error) {
    console.error('Ошибка оформления заказа:', error);
    showNotification(`Ошибка: ${error.message}`, 'error');
  }
}

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================

function formatPrice(price) {
  if (typeof price === 'string') {
    price = parseFloat(price.replace(/[^\d]/g, '')) || 0;
  }
  
  return price.toLocaleString('ru-RU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }) + ' ₽';
}

function showNotification(message, type = 'info') {
  console.log(`Уведомление [${type}]:`, message);
  
  // Удаляем предыдущее уведомление, если есть
  let notificationContainer = document.getElementById('notification-container');
  if (notificationContainer) {
    notificationContainer.remove();
  }
  
  notificationContainer = document.createElement('div');
  notificationContainer.id = 'notification-container';
  notificationContainer.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 9999;
    max-width: 350px;
  `;
  document.body.appendChild(notificationContainer);
  
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.style.cssText = `
    background: ${type === 'error' ? '#f44336' : type === 'success' ? '#4caf50' : type === 'warning' ? '#ff9800' : '#2196f3'};
    color: white;
    padding: 15px 20px;
    margin-bottom: 10px;
    border-radius: 5px;
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    display: flex;
    justify-content: space-between;
    align-items: center;
    animation: slideIn 0.3s ease-out;
  `;
  
  notification.innerHTML = `
    <span class="notification-message" style="flex: 1; margin-right: 10px;">${message}</span>
    <button class="notification-close" style="background: none; border: none; color: white; font-size: 20px; cursor: pointer; line-height: 1;">&times;</button>
  `;
  
  notificationContainer.appendChild(notification);
  
  // Обработчик закрытия
  const closeBtn = notification.querySelector('.notification-close');
  closeBtn.onclick = () => {
    notification.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => {
      notification.remove();
      if (notificationContainer.children.length === 0) {
        notificationContainer.remove();
      }
    }, 300);
  };
  
  // Автоматическое удаление через 5 секунд
  setTimeout(() => {
    if (notification.parentNode) {
      notification.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.remove();
          if (notificationContainer.children.length === 0) {
            notificationContainer.remove();
          }
        }
      }, 300);
    }
  }, 5000);
  
  // Добавляем стили анимации
  if (!document.querySelector('#notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
}

// Глобальные функции
window.updateCartItemQuantity = updateCartItemQuantity;
window.removeCartItem = removeCartItem;
window.checkout = checkout;
window.showNotification = showNotification;
window.loadCartPage = loadCartPage;
window.activateCategoryTab = activateCategoryTab;

if (window.updateCartCounter) {
    window.updateCartCounter();
} else {
    console.log('updateCartCounter еще не загружена, отложенный вызов...');
    setTimeout(() => {
        if (window.updateCartCounter) window.updateCartCounter();
    }, 500);
}

// Функция для установки фильтра категории из футера
window.setCategoryFilter = function(category, event) {
  if (event) event.preventDefault();
  
  // Сохраняем выбранную категорию
  sessionStorage.setItem('selectedCategory', category);
  
  // Если мы уже на странице каталога, обновляем фильтр
  if (window.location.pathname.includes('catalog.html')) {
    activateCategoryTab(category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // Иначе переходим на каталог с параметром категории
  else {
    if (category !== 'all') {
      window.location.href = `catalog.html?category=${category}`;
    } else {
      window.location.href = 'catalog.html';
    }
  }
};

// При загрузке каталога проверяем сохраненную категорию
document.addEventListener('DOMContentLoaded', function() {
  if (window.location.pathname.includes('catalog.html')) {
    const savedCategory = sessionStorage.getItem('selectedCategory');
    const urlParams = new URLSearchParams(window.location.search);
    const urlCategory = urlParams.get('category');
    
    // Приоритет у параметра URL, затем у сохраненного значения
    const categoryToActivate = urlCategory || savedCategory || 'all';
    
    if (savedCategory && !urlCategory && savedCategory !== 'all') {
      // Если есть сохраненная категория, но нет в URL, добавляем в URL
      const newUrl = `catalog.html?category=${savedCategory}`;
      window.history.replaceState({path: newUrl}, '', newUrl);
    }
  }

});
