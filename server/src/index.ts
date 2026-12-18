import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'path';
import fs from 'fs';
import { pool } from './db';

type Role = 'USER' | 'ADMIN';
type AuthRequest = Request & { user?: { id: number; role: Role } };

const app = express();
const port = Number(process.env.PORT || 4000);
const jwtSecret = process.env.JWT_SECRET || 'development-secret';

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

function signToken(id: number, role: Role) {
  return jwt.sign({ id, role }, jwtSecret, { expiresIn: '7d' });
}

function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Требуется авторизация' });
  }
  try {
    const payload = jwt.verify(header.slice(7), jwtSecret) as { id: number; role: Role };
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ message: 'Недействительный токен' });
  }
}

function authorizeAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Недостаточно прав' });
  }
  next();
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body as Record<string, string>;
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: 'Заполните все поля' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Введите корректный email' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Пароль должен содержать не менее 6 символов' });
  }
  try {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length) {
      return res.status(409).json({ message: 'Пользователь с таким email уже существует' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
      [name.trim(), email.trim().toLowerCase(), passwordHash, 'USER'],
    );
    const user = result.rows[0];
    res.status(201).json({ token: signToken(user.id, user.role), user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Не удалось создать аккаунт' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body as Record<string, string>;
  if (!email || !password) {
    return res.status(400).json({ message: 'Введите email и пароль' });
  }
  const result = await pool.query(
    'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
    [email.trim().toLowerCase()],
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: 'Неверный email или пароль' });
  }
  res.json({
    token: signToken(user.id, user.role),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

app.get('/api/auth/me', authenticate, async (req: AuthRequest, res) => {
  const result = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = $1',
    [req.user!.id],
  );
  if (!result.rows[0]) return res.status(404).json({ message: 'Пользователь не найден' });
  res.json(result.rows[0]);
});

app.get('/api/categories', async (_req, res) => {
  const result = await pool.query('SELECT id, name, slug FROM categories ORDER BY id');
  res.json(result.rows);
});

app.get('/api/products', async (req, res) => {
  const search = String(req.query.search || '').trim();
  const category = String(req.query.category || '').trim();
  const values: unknown[] = [];
  const conditions: string[] = [];
  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(p.name ILIKE $${values.length} OR p.description ILIKE $${values.length})`);
  }
  if (category) {
    values.push(category);
    conditions.push(`c.slug = $${values.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    ${where}
    ORDER BY p.is_featured DESC, p.id
  `, values);
  res.json(result.rows);
});

app.get('/api/products/:id', async (req, res) => {
  const result = await pool.query(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.id = $1
  `, [req.params.id]);
  if (!result.rows[0]) return res.status(404).json({ message: 'Товар не найден' });
  res.json(result.rows[0]);
});

app.post('/api/products', authenticate, authorizeAdmin, async (req, res) => {
  const { name, description, price, weight, categoryId, imageUrl, isFeatured } = req.body;
  if (!name?.trim() || !description?.trim() || !price || !categoryId) {
    return res.status(400).json({ message: 'Заполните обязательные поля товара' });
  }
  const result = await pool.query(`
    INSERT INTO products (name, description, price, weight, image_url, category_id, is_featured)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    RETURNING *
  `, [name.trim(), description.trim(), price, weight || null, imageUrl || null, categoryId, Boolean(isFeatured)]);
  res.status(201).json(result.rows[0]);
});

app.put('/api/products/:id', authenticate, authorizeAdmin, async (req, res) => {
  const { name, description, price, weight, categoryId, imageUrl, isFeatured } = req.body;
  const result = await pool.query(`
    UPDATE products SET name=$1, description=$2, price=$3, weight=$4,
      image_url=$5, category_id=$6, is_featured=$7
    WHERE id=$8
    RETURNING *
  `, [name, description, price, weight, imageUrl, categoryId, Boolean(isFeatured), req.params.id]);
  if (!result.rows[0]) return res.status(404).json({ message: 'Товар не найден' });
  res.json(result.rows[0]);
});

app.delete('/api/products/:id', authenticate, authorizeAdmin, async (req, res) => {
  const result = await pool.query('DELETE FROM products WHERE id=$1 RETURNING id', [req.params.id]);
  if (!result.rows[0]) return res.status(404).json({ message: 'Товар не найден' });
  res.status(204).send();
});

app.post('/api/orders', authenticate, async (req: AuthRequest, res) => {
  const { customerName, phone, address, items } = req.body;
  if (!customerName?.trim() || !phone?.trim() || !address?.trim() || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ message: 'Заполните данные доставки и состав заказа' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let total = 0;
    for (const item of items) {
      const product = await client.query('SELECT price FROM products WHERE id=$1', [item.productId]);
      if (!product.rows[0]) throw new Error('Товар не найден');
      total += Number(product.rows[0].price) * Number(item.quantity);
    }
    const order = await client.query(`
      INSERT INTO orders (user_id, customer_name, phone, address, total)
      VALUES ($1,$2,$3,$4,$5) RETURNING *
    `, [req.user!.id, customerName.trim(), phone.trim(), address.trim(), total]);
    for (const item of items) {
      const product = await client.query('SELECT price FROM products WHERE id=$1', [item.productId]);
      await client.query(`
        INSERT INTO order_items (order_id, product_id, quantity, price)
        VALUES ($1,$2,$3,$4)
      `, [order.rows[0].id, item.productId, item.quantity, product.rows[0].price]);
    }
    await client.query('COMMIT');
    res.status(201).json(order.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(400).json({ message: error instanceof Error ? error.message : 'Не удалось оформить заказ' });
  } finally {
    client.release();
  }
});

app.get('/api/orders/my', authenticate, async (req: AuthRequest, res) => {
  const result = await pool.query(`
    SELECT o.*, COALESCE(json_agg(json_build_object(
      'productId', oi.product_id,
      'name', p.name,
      'quantity', oi.quantity,
      'price', oi.price
    )) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id=o.id
    LEFT JOIN products p ON p.id=oi.product_id
    WHERE o.user_id=$1
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `, [req.user!.id]);
  res.json(result.rows);
});

app.get('/api/admin/orders', authenticate, authorizeAdmin, async (_req, res) => {
  const result = await pool.query(`
    SELECT o.*, u.email AS user_email
    FROM orders o LEFT JOIN users u ON u.id=o.user_id
    ORDER BY o.created_at DESC
  `);
  res.json(result.rows);
});

app.patch('/api/admin/orders/:id/status', authenticate, authorizeAdmin, async (req, res) => {
  const status = String(req.body.status || '').toUpperCase();
  if (!['NEW', 'PREPARING', 'DELIVERING', 'COMPLETED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ message: 'Некорректный статус заказа' });
  }
  const result = await pool.query('UPDATE orders SET status=$1 WHERE id=$2 RETURNING *', [status, req.params.id]);
  if (!result.rows[0]) return res.status(404).json({ message: 'Заказ не найден' });
  res.json(result.rows[0]);
});

app.post('/api/chat', (req, res) => {
  const message = String(req.body.message || '').toLowerCase();
  let answer = 'Я могу подсказать ассортимент, время доставки и способы оплаты.';
  if (message.includes('достав')) answer = 'Доставка по городу доступна с 10:00 до 22:00. Заказ обычно доставляют за 60–90 минут.';
  if (message.includes('хлеб') || message.includes('свеже')) answer = 'Каждое утро мы выпекаем бородинский хлеб, багеты и сдобные булочки. Добавить товар в корзину можно прямо из каталога.';
  if (message.includes('оплат')) answer = 'Можно оплатить заказ картой при оформлении или наличными курьеру.';
  if (message.includes('адрес') || message.includes('контакт')) answer = 'Адрес пекарни: улица Хлебная, 25. Телефон для связи: +7 700 555 44 33.';
  res.json({ answer });
});

const distPath = path.resolve(process.cwd(), 'client/dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  res.status(500).json({ message: 'Внутренняя ошибка сервера' });
});

app.listen(port, () => {
  console.log(`BreadHub API running at http://localhost:${port}`);
});
