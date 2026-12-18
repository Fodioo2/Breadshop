import bcrypt from 'bcryptjs';
import { pool } from './db';

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(190) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'USER',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) UNIQUE NOT NULL,
      slug VARCHAR(100) UNIQUE NOT NULL
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(160) NOT NULL,
      description TEXT NOT NULL,
      price NUMERIC(10,2) NOT NULL,
      weight VARCHAR(40),
      image_url TEXT,
      category_id INTEGER REFERENCES categories(id),
      is_featured BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      customer_name VARCHAR(100) NOT NULL,
      phone VARCHAR(40) NOT NULL,
      address TEXT NOT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'NEW',
      total NUMERIC(10,2) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      price NUMERIC(10,2) NOT NULL
    );
  `);

  const categoryRows = [
    ['Хлеб', 'bread'],
    ['Булочки', 'buns'],
    ['Торты и пирожные', 'cakes'],
    ['Выпечка', 'pastry'],
  ];
  for (const [name, slug] of categoryRows) {
    await pool.query(
      'INSERT INTO categories (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO NOTHING',
      [name, slug],
    );
  }

  const adminHash = await bcrypt.hash('Admin123!', 10);
  const userHash = await bcrypt.hash('User123!', 10);
  await pool.query(`
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('Администратор', 'admin@breadhub.kz', $1, 'ADMIN')
    ON CONFLICT (email) DO NOTHING
  `, [adminHash]);
  await pool.query(`
    INSERT INTO users (name, email, password_hash, role)
    VALUES ('Тестовый клиент', 'user@breadhub.kz', $1, 'USER')
    ON CONFLICT (email) DO NOTHING
  `, [userHash]);

  const productCount = await pool.query('SELECT COUNT(*)::int AS count FROM products');
  if (productCount.rows[0].count === 0) {
    const products = [
      ['Французский багет', 'Хрустящий багет ручной работы с золотистой корочкой.', 950, '400 г', 'bread', true],
      ['Бородинский хлеб', 'Ароматный ржаной хлеб с кориандром и солодом.', 720, '500 г', 'bread', true],
      ['Булочка с корицей', 'Мягкая булочка со сливочной начинкой и корицей.', 450, '120 г', 'buns', true],
      ['Круассан с шоколадом', 'Слоёный круассан с бельгийским шоколадом.', 680, '150 г', 'pastry', true],
      ['Фокачча с розмарином', 'Итальянская лепёшка с оливковым маслом и травами.', 890, '350 г', 'bread', false],
      ['Торт «Медовик»', 'Нежные медовые коржи со сливочно-сметанным кремом.', 12500, '1.2 кг', 'cakes', true],
      ['Сдобный ролл с маком', 'Пышная сдобная булочка с натуральным маком.', 520, '130 г', 'buns', false],
      ['Эклер ванильный', 'Заварное пирожное с нежным ванильным кремом.', 750, '100 г', 'cakes', false],
    ];
    for (const [name, description, price, weight, slug, featured] of products) {
      await pool.query(`
        INSERT INTO products (name, description, price, weight, image_url, category_id, is_featured)
        SELECT $1, $2, $3, $4,
          '/images/product-' || c.slug || '.svg',
          c.id, $6
        FROM categories c WHERE c.slug = $5
      `, [name, description, price, weight, slug, featured]);
    }
  }

  console.log('Database initialized.');
  await pool.end();
}

initDb().catch((error) => {
  console.error(error);
  process.exit(1);
});
