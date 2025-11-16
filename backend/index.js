// Simple e-commerce backend (Express + SQLite)
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const { nanoid } = require('nanoid');

const app = express();
app.use(cors());
app.use(bodyParser.json());

let db;
(async () => {
  db = await open({ filename: './db.sqlite', driver: sqlite3.Database });
  await db.exec(`CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY, name TEXT, price REAL, stock INTEGER
  )`);
  await db.exec(`CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, product_id TEXT, qty INTEGER, status TEXT, total REAL, created_at TEXT
  )`);

  const row = await db.get('SELECT COUNT(*) as c FROM products');
  if (row.c === 0) {
    const products = [
      { id: nanoid(), name: 'T-shirt', price: 499, stock: 10 },
      { id: nanoid(), name: 'Sneakers', price: 1999, stock: 5 },
      { id: nanoid(), name: 'Backpack', price: 899, stock: 7 }
    ];
    const stmt = await db.prepare('INSERT INTO products(id,name,price,stock) VALUES (?,?,?,?)');
    for (const p of products) {
      await stmt.run(p.id, p.name, p.price, p.stock);
    }
    await stmt.finalize();
    console.log('Seeded products');
  }
})().catch(err => console.error(err));

// Get products
app.get('/products', async (req, res) => {
  const products = await db.all('SELECT * FROM products');
  res.json(products);
});

// Place order
app.post('/orders', async (req, res) => {
  const { productId, qty } = req.body;
  if (!productId || !qty || qty <= 0) return res.status(400).json({ error: 'productId and qty (>0) required' });

  const product = await db.get('SELECT * FROM products WHERE id = ?', productId);
  if (!product) return res.status(404).json({ error: 'product not found' });
  if (product.stock < qty) return res.status(400).json({ error: 'insufficient stock' });

  const orderId = nanoid();
  const total = product.price * qty;
  const now = new Date().toISOString();

  await db.run('UPDATE products SET stock = stock - ? WHERE id = ?', qty, productId);
  await db.run('INSERT INTO orders(id, product_id, qty, status, total, created_at) VALUES (?,?,?,?,?,?)',
               orderId, productId, qty, 'PLACED', total, now);

  res.json({ orderId, status: 'PLACED', total });
});

// Get order by id
app.get('/orders/:id', async (req, res) => {
  const id = req.params.id;
  const order = await db.get(
    `SELECT o.id, o.qty, o.status, o.total, o.created_at, p.name AS product_name
     FROM orders o JOIN products p ON o.product_id = p.id WHERE o.id = ?`, id);
  if (!order) return res.status(404).json({ error: 'order not found' });
  res.json(order);
});

// Mock payment (mark PAID)
app.post('/payments', async (req, res) => {
  const { orderId } = req.body;
  const order = await db.get('SELECT * FROM orders WHERE id = ?', orderId);
  if (!order) return res.status(404).json({ error: 'order not found' });
  await db.run('UPDATE orders SET status = ? WHERE id = ?', 'PAID', orderId);
  res.json({ orderId, status: 'PAID' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
