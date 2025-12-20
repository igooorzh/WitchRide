// check-tables.js
const db = require('./database/config');

async function checkTables() {
  console.log('🔍 Проверка таблиц в базе данных...\n');
  
  try {
    const tables = ['users', 'products', 'categories', 'cart_items'];
    
    for (const table of tables) {
      const result = await db.query(
        `SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        )`,
        [table]
      );
      
      if (result.rows[0].exists) {
        console.log(`✅ Таблица "${table}" существует.`);
      } else {
        console.log(`❌ Таблица "${table}" НЕ найдена.`);
      }
    }
    console.log('\n✅ Проверка завершена.');
  } catch (error) {
    console.error('❌ Ошибка при проверке таблиц:', error.message);
    console.log('\n💡 Вероятная проблема:');
    console.log('1. Таблицы не были созданы. Запустите `node migrations.js` или `node create-tables.js`.');
    console.log('2. В файле `config.js` до сих пор есть код, который пытается загрузить `.env` и ломает подключение.');
  }
}

checkTables();
