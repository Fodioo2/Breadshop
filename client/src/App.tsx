import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  ArrowRight, ChevronRight, CircleUserRound, Clock3, Heart, Menu,
  Minus, Plus, Search, ShoppingBag, Trash2, Wheat, X,
} from 'lucide-react';
import './App.css';

type User = { id: number; name: string; email: string; role: 'USER' | 'ADMIN' };
type Category = { id: number; name: string; slug: string };
type Product = {
  id: number; name: string; description: string; price: string;
  weight: string; image_url: string; category_id: number;
  category_name: string; category_slug: string; is_featured: boolean;
};
type CartItem = Product & { quantity: number };

const api = '';

async function apiFetch(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('breadhub-token');
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${api}/api${path}`, { ...options, headers });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Произошла ошибка');
  return data;
}

function Header({ cartCount, user, onLogout }: { cartCount: number; user: User | null; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="header">
      <div className="container nav">
        <Link className="brand" to="/" aria-label="BreadHub на главную">
          <span className="brand-mark"><Wheat size={21} /></span>
          <span>Bread<span>Hub</span></span>
        </Link>
        <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Меню">
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? 'nav-links open' : 'nav-links'}>
          <NavLink to="/" onClick={() => setOpen(false)}>Главная</NavLink>
          <NavLink to="/catalog" onClick={() => setOpen(false)}>Каталог</NavLink>
          <NavLink to="/about" onClick={() => setOpen(false)}>О нас</NavLink>
          {user?.role === 'ADMIN' && <NavLink to="/admin" onClick={() => setOpen(false)}>Админка</NavLink>}
        </nav>
        <div className="nav-actions">
          {user ? (
            <div className="account-wrap">
              <Link className="icon-btn account-btn" to="/account" title={user.name}><CircleUserRound /></Link>
              <button className="logout-btn" onClick={onLogout}>Выйти</button>
            </div>
          ) : (
            <Link className="icon-btn" to="/login" title="Войти"><CircleUserRound /></Link>
          )}
          <Link className="icon-btn cart-btn" to="/cart" title="Корзина">
            <ShoppingBag />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </Link>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div className="brand footer-brand"><span className="brand-mark"><Wheat size={21} /></span><span>Bread<span>Hub</span></span></div>
          <p>Свежая выпечка каждый день, приготовленная с любовью.</p>
        </div>
        <div><h4>Разделы</h4><Link to="/catalog">Каталог</Link><Link to="/about">О нас</Link><Link to="/account">Личный кабинет</Link></div>
        <div><h4>Контакты</h4><p>+7 700 555 44 33</p><p>ул. Хлебная, 25</p><p>Ежедневно 8:00–22:00</p></div>
      </div>
      <div className="container copyright">© 2026 BreadHub. Свежесть в каждом кусочке.</div>
    </footer>
  );
}

function ProductCard({ product, onAdd }: { product: Product; onAdd: (product: Product) => void }) {
  const [liked, setLiked] = useState(false);
  return (
    <article className="product-card">
      <div className="product-image">
        <span className="category-chip">{product.category_name}</span>
        <button className={liked ? 'heart liked' : 'heart'} onClick={() => setLiked(!liked)} aria-label="В избранное"><Heart fill={liked ? 'currentColor' : 'none'} /></button>
        <Link to={`/product/${product.id}`}><img src={`/images/${product.category_slug}.svg`} alt={product.name} /></Link>
      </div>
      <div className="product-info">
        <Link to={`/product/${product.id}`}><h3>{product.name}</h3></Link>
        <p>{product.weight}</p>
        <div className="product-bottom">
          <strong>{Number(product.price).toLocaleString('ru-RU')} ₸</strong>
          <button className="add-btn" onClick={() => onAdd(product)} aria-label={`Добавить ${product.name}`}><Plus /></button>
        </div>
      </div>
    </article>
  );
}

function Home({ products, onAdd }: { products: Product[]; onAdd: (p: Product) => void }) {
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><Wheat size={16} /> Выпекаем с любовью</span>
            <h1>Свежая выпечка<br /><em>каждый день</em></h1>
            <p>Ароматный хлеб, нежные булочки и авторские десерты из натуральных ингредиентов.</p>
            <div className="hero-actions">
              <Link className="primary-btn" to="/catalog">Перейти в каталог <ArrowRight /></Link>
              <Link className="text-btn" to="/about">О нашей пекарне <ChevronRight /></Link>
            </div>
            <div className="hero-proof"><div><strong>12+</strong><span>видов выпечки</span></div><div><strong>100%</strong><span>натурально</span></div><div><strong>7 лет</strong><span>печём для вас</span></div></div>
          </div>
          <div className="hero-visual">
            <div className="fresh-badge"><Clock3 /><span>Свежая выпечка<br /><strong>с 8:00</strong></span></div>
            <div className="hero-circle"><img src="/images/hero.svg" alt="Свежая выпечка BreadHub" /></div>
          </div>
        </div>
      </section>
      <section className="container section">
        <div className="section-head"><div><span className="eyebrow">Наш выбор</span><h2>Популярные изделия</h2></div><Link className="text-btn" to="/catalog">Все товары <ArrowRight /></Link></div>
        <div className="product-grid">{products.filter(p => p.is_featured).slice(0, 4).map(p => <ProductCard key={p.id} product={p} onAdd={onAdd} />)}</div>
      </section>
      <section className="values">
        <div className="container value-grid">
          <div><span>01</span><h3>Натуральные продукты</h3><p>Только мука высшего сорта, живые дрожжи и свежие ингредиенты.</p></div>
          <div><span>02</span><h3>Ежедневная выпечка</h3><p>Начинаем печь рано утром, чтобы вы получили тёплый хлеб.</p></div>
          <div><span>03</span><h3>Быстрая доставка</h3><p>Аккуратная доставка к вам в течение 60–90 минут.</p></div>
        </div>
      </section>
    </>
  );
}

function Catalog({ products, onAdd }: { products: Product[]; onAdd: (p: Product) => void }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => { apiFetch('/categories').then(setCategories).catch(() => setCategories([])); }, []);
  const visible = products.filter(p =>
    (!category || p.category_slug === category) &&
    (!search || `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase()))
  );
  return (
    <main className="container catalog-page">
      <div className="page-heading"><span className="eyebrow">Fresh from oven</span><h1>Каталог выпечки</h1></div>
      <div className="catalog-toolbar">
        <div className="search-box"><Search /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск по названию" /></div>
        <div className="filters">
          <button className={!category ? 'active' : ''} onClick={() => setCategory('')}>Все</button>
          {categories.map(c => <button key={c.id} className={category === c.slug ? 'active' : ''} onClick={() => setCategory(c.slug)}>{c.name}</button>)}
        </div>
      </div>
      <p className="result-count">Найдено изделий: {visible.length}</p>
      <div className="product-grid">{visible.map(p => <ProductCard key={p.id} product={p} onAdd={onAdd} />)}</div>
    </main>
  );
}

function ProductDetail({ products, onAdd }: { products: Product[]; onAdd: (p: Product) => void }) {
  const { id } = useParams();
  const product = products.find(p => p.id === Number(id));
  if (!product) return <main className="container empty-page"><h1>Товар не найден</h1><Link className="primary-btn" to="/catalog">В каталог</Link></main>;
  return (
    <main className="container detail-page">
      <Link className="back-link" to="/catalog">← Все товары</Link>
      <div className="detail-grid">
        <div className="detail-image"><img src={`/images/${product.category_slug}.svg`} alt={product.name} /></div>
        <div className="detail-copy">
          <span className="category-chip static">{product.category_name}</span>
          <h1>{product.name}</h1>
          <p className="detail-description">{product.description}</p>
          <div className="detail-meta"><span><strong>{product.weight}</strong><small>Вес</small></span><span><strong>Свежий</strong><small>Сегодня</small></span></div>
          <div className="detail-buy"><strong>{Number(product.price).toLocaleString('ru-RU')} ₸</strong><button className="primary-btn" onClick={() => onAdd(product)}>В корзину <ShoppingBag /></button></div>
        </div>
      </div>
    </main>
  );
}

function AuthPage({ mode, setUser }: { mode: 'login' | 'register'; setUser: (u: User) => void }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true); setError('');
    try {
      const data = await apiFetch(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(form) });
      localStorage.setItem('breadhub-token', data.token);
      setUser(data.user);
      navigate(data.user.role === 'ADMIN' ? '/admin' : '/');
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link className="brand auth-brand" to="/"><span className="brand-mark"><Wheat size={21} /></span><span>Bread<span>Hub</span></span></Link>
        <h1>{mode === 'login' ? 'С возвращением' : 'Создать аккаунт'}</h1>
        <p>{mode === 'login' ? 'Войдите, чтобы оформить заказ' : 'Регистрируйтесь для быстрого оформления'}</p>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={submit}>
          {mode === 'register' && <label>Имя<input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Ваше имя" /></label>}
          <label>Email<input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="name@example.com" /></label>
          <label>Пароль<input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="Минимум 6 символов" /></label>
          <button className="primary-btn full" disabled={loading}>{loading ? 'Подождите...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'} <ArrowRight /></button>
        </form>
        <p className="auth-switch">{mode === 'login' ? 'Нет аккаунта?' : 'Уже есть аккаунт?'} <Link to={mode === 'login' ? '/register' : '/login'}>{mode === 'login' ? 'Регистрация' : 'Войти'}</Link></p>
      </div>
    </main>
  );
}

function Cart({ items, setItems, user }: { items: CartItem[]; setItems: (items: CartItem[]) => void; user: User | null }) {
  const [form, setForm] = useState({ customerName: user?.name || '', phone: '', address: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const total = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const change = (id: number, quantity: number) => setItems(quantity <= 0 ? items.filter(i => i.id !== id) : items.map(i => i.id === id ? { ...i, quantity } : i));
  const checkout = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return navigate('/login');
    setLoading(true); setMessage('');
    try {
      await apiFetch('/orders', { method: 'POST', body: JSON.stringify({
        ...form,
        items: items.map(i => ({ productId: i.id, quantity: i.quantity })),
      }) });
      setItems([]); setMessage('Заказ успешно оформлен!');
    } catch (e) { setMessage((e as Error).message); }
    finally { setLoading(false); }
  };
  if (!items.length) return <main className="container empty-page"><ShoppingBag /><h1>Корзина пуста</h1><p>Добавьте любимую выпечку из каталога.</p><Link className="primary-btn" to="/catalog">Перейти в каталог</Link></main>;
  return (
    <main className="container cart-page">
      <div className="page-heading"><span className="eyebrow">Ваш заказ</span><h1>Корзина</h1></div>
      <div className="cart-grid">
        <div className="cart-items">
          {items.map(item => (
            <div className="cart-item" key={item.id}>
              <img src={`/images/${item.category_slug}.svg`} alt={item.name} />
              <div className="cart-item-name"><h3>{item.name}</h3><p>{item.weight}</p></div>
              <div className="quantity"><button onClick={() => change(item.id, item.quantity - 1)}><Minus /></button><span>{item.quantity}</span><button onClick={() => change(item.id, item.quantity + 1)}><Plus /></button></div>
              <strong>{(Number(item.price) * item.quantity).toLocaleString('ru-RU')} ₸</strong>
              <button className="trash" onClick={() => change(item.id, 0)}><Trash2 /></button>
            </div>
          ))}
        </div>
        <form className="order-card" onSubmit={checkout}>
          <h2>Оформление</h2>
          <label>Имя<input value={form.customerName} onChange={e => setForm({...form, customerName: e.target.value})} required /></label>
          <label>Телефон<input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="+7 777..." required /></label>
          <label>Адрес доставки<textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})} required /></label>
          <div className="order-total"><span>Итого</span><strong>{total.toLocaleString('ru-RU')} ₸</strong></div>
          {message && <div className="form-error">{message}</div>}
          <button className="primary-btn full" disabled={loading}>{loading ? 'Оформляем...' : 'Оформить заказ'} <ArrowRight /></button>
        </form>
      </div>
    </main>
  );
}

function About() {
  return (
    <main className="container about-page">
      <div className="page-heading"><span className="eyebrow">Наша история</span><h1>Пекарня с душой</h1></div>
      <div className="about-grid"><div className="about-image"><img src="/images/hero.svg" alt="Пекарня BreadHub" /></div><div><h2>Каждое утро начинается с теста</h2><p>Мы используем проверенные рецепты, натуральное муку и даём тесту созревать медленно. Именно поэтому хлеб имеет глубокий вкус и хрустящую корочку.</p><p>В BreadHub можно выбрать свежую выпечку, оформить доставку и получить заказ к началу рабочего дня или на ужин.</p></div></div>
    </main>
  );
}

function Account({ user }: { user: User | null }) {
  const [orders, setOrders] = useState<any[]>([]);
  useEffect(() => { if (user) apiFetch('/orders/my').then(setOrders).catch(() => setOrders([])); }, [user]);
  if (!user) return <main className="container empty-page"><h1>Войдите в аккаунт</h1><Link className="primary-btn" to="/login">Войти</Link></main>;
  return (
    <main className="container account-page">
      <div className="page-heading"><span className="eyebrow">Личный кабинет</span><h1>{user.name}</h1></div>
      <div className="account-card"><h2>Мои заказы</h2>{orders.length ? orders.map(order => <div className="order-row" key={order.id}><span>Заказ №{order.id}</span><span>{order.status}</span><strong>{Number(order.total).toLocaleString('ru-RU')} ₸</strong></div>) : <p>Заказов пока нет.</p>}</div>
    </main>
  );
}

function Admin() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', weight: '', categoryId: '', isFeatured: false });
  const load = () => Promise.all([apiFetch('/products'), apiFetch('/admin/orders'), apiFetch('/categories')]).then(([p,o,c]) => { setProducts(p); setOrders(o); setCategories(c); });
  useEffect(() => { load().catch(console.error); }, []);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = { ...form, categoryId: Number(form.categoryId), price: Number(form.price), imageUrl: null };
    await apiFetch(editing ? `/products/${editing.id}` : '/products', { method: editing ? 'PUT' : 'POST', body: JSON.stringify(body) });
    setEditing(null); setForm({ name: '', description: '', price: '', weight: '', categoryId: '', isFeatured: false }); load();
  };
  const edit = (product: Product) => { setEditing(product); setForm({ name: product.name, description: product.description, price: product.price, weight: product.weight, categoryId: String(product.category_id), isFeatured: Boolean(product.is_featured) }); };
  const remove = async (id: number) => { if (confirm('Удалить товар?')) { await apiFetch(`/products/${id}`, { method: 'DELETE' }); load(); } };
  const status = async (id: number, value: string) => { await apiFetch(`/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: value }) }); load(); };
  return (
    <main className="container admin-page">
      <div className="page-heading"><span className="eyebrow">Управление магазином</span><h1>Администратор</h1></div>
      <div className="admin-grid">
        <form className="order-card admin-form" onSubmit={submit}>
          <h2>{editing ? 'Редактировать товар' : 'Новый товар'}</h2>
          <label>Название<input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></label>
          <label>Описание<textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} required /></label>
          <label>Цена<input type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} required /></label>
          <label>Вес<input value={form.weight} onChange={e => setForm({...form, weight: e.target.value})} /></label>
          <label>Категория<select value={form.categoryId} onChange={e => setForm({...form, categoryId: e.target.value})} required><option value="">Выберите</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="check-label"><input type="checkbox" checked={form.isFeatured} onChange={e => setForm({...form, isFeatured: e.target.checked})} /> Популярное изделие</label>
          <button className="primary-btn full">{editing ? 'Сохранить' : 'Добавить товар'}</button>
        </form>
        <div className="admin-data">
          <h2>Товары</h2>
          <div className="admin-table">{products.map(p => <div className="admin-row" key={p.id}><div><strong>{p.name}</strong><small>{p.category_name}</small></div><strong>{Number(p.price).toLocaleString('ru-RU')} ₸</strong><button onClick={() => edit(p)}>Изменить</button><button className="danger" onClick={() => remove(p.id)}>Удалить</button></div>)}</div>
          <h2>Заказы</h2>
          <div className="admin-table">{orders.map(o => <div className="admin-row" key={o.id}><div><strong>Заказ №{o.id}</strong><small>{o.customer_name}</small></div><strong>{Number(o.total).toLocaleString('ru-RU')} ₸</strong><select value={o.status} onChange={e => status(o.id, e.target.value)}><option value="NEW">Новый</option><option value="PREPARING">Готовится</option><option value="DELIVERING">Доставляется</option><option value="COMPLETED">Завершён</option><option value="CANCELLED">Отменён</option></select></div>)}</div>
        </div>
      </div>
    </main>
  );
}

function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ from: 'bot', text: 'Здравствуйте! Чем могу помочь?' }]);
  const [text, setText] = useState('');
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    const message = text.trim(); setText('');
    setMessages(m => [...m, { from: 'user', text: message }]);
    const data = await apiFetch('/chat', { method: 'POST', body: JSON.stringify({ message }) });
    setMessages(m => [...m, { from: 'bot', text: data.answer }]);
  };
  return (
    <div className="chat-wrap">
      {open && <div className="chat-window"><div className="chat-head"><span><Wheat /> BreadBot</span><button onClick={() => setOpen(false)}><X /></button></div><div className="chat-messages">{messages.map((m,i) => <div key={i} className={`chat-message ${m.from}`}>{m.text}</div>)}</div><form onSubmit={send}><input value={text} onChange={e => setText(e.target.value)} placeholder="Задать вопрос..." /><button><ArrowRight /></button></form></div>}
      <button className="chat-button" onClick={() => setOpen(!open)} aria-label="Открыть чат"><Wheat /></button>
    </div>
  );
}

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try { return JSON.parse(localStorage.getItem('breadhub-cart') || '[]'); }
    catch { return []; }
  });

  useEffect(() => {
    apiFetch('/products').then(setProducts).catch(console.error);
    const token = localStorage.getItem('breadhub-token');
    if (token) apiFetch('/auth/me').then(setUser).catch(() => localStorage.removeItem('breadhub-token'));
  }, []);

  useEffect(() => {
    localStorage.setItem('breadhub-cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product: Product) => {
    setCart(current => {
      const existing = current.find(item => item.id === product.id);
      return existing
        ? current.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { ...product, quantity: 1 }];
    });
  };

  const logout = () => {
    localStorage.removeItem('breadhub-token');
    setUser(null);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <BrowserRouter>
      <Header cartCount={cartCount} user={user} onLogout={logout} />
      <Routes>
        <Route path="/" element={<Home products={products} onAdd={addToCart} />} />
        <Route path="/catalog" element={<Catalog products={products} onAdd={addToCart} />} />
        <Route path="/product/:id" element={<ProductDetail products={products} onAdd={addToCart} />} />
        <Route path="/login" element={<AuthPage mode="login" setUser={setUser} />} />
        <Route path="/register" element={<AuthPage mode="register" setUser={setUser} />} />
        <Route path="/cart" element={<Cart items={cart} setItems={setCart} user={user} />} />
        <Route path="/account" element={<Account user={user} />} />
        <Route path="/about" element={<About />} />
        <Route path="/admin" element={user?.role === 'ADMIN' ? <Admin /> : <main className="container empty-page"><h1>Доступ запрещён</h1><Link className="primary-btn" to="/">На главную</Link></main>} />
      </Routes>
      <Footer />
      <ChatBot />
    </BrowserRouter>
  );
}

export default App;
