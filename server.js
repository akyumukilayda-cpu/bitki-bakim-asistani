const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// DATABASE_URL varsa PostgreSQL, yoksa (yerel deneme) bellek kullanılır
const DB_URL = process.env.DATABASE_URL;
const pool = DB_URL
  ? new Pool({ connectionString: DB_URL, ssl: DB_URL.includes('localhost') ? false : { rejectUnauthorized: false } })
  : null;
let memory = [];
let nextId = 1;

async function initDb() {
  if (!pool) {
    console.log('DATABASE_URL yok: veriler bellekte tutuluyor (sadece deneme için).');
    return;
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS plants (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      species TEXT,
      interval_days INTEGER NOT NULL CHECK (interval_days > 0),
      last_watered TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      water_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
  console.log('Veritabanı hazır.');
}

// async hataları Express'e iletmek için yardımcı
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

// Tüm bitkileri listele
app.get('/api/plants', wrap(async (req, res) => {
  if (!pool) return res.json(memory);
  const { rows } = await pool.query('SELECT * FROM plants ORDER BY created_at');
  res.json(rows);
}));

// Yeni bitki ekle
app.post('/api/plants', wrap(async (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 60);
  const species = String(req.body.species || '').trim().slice(0, 60);
  const interval = parseInt(req.body.interval_days, 10);
  if (!name || !(interval > 0 && interval <= 60)) {
    return res.status(400).json({ error: 'Bitkiye bir isim ver ve 1–60 gün arası bir sulama aralığı seç.' });
  }
  if (!pool) {
    const now = new Date().toISOString();
    const plant = { id: nextId++, name, species, interval_days: interval, last_watered: now, water_count: 0, created_at: now };
    memory.push(plant);
    return res.status(201).json(plant);
  }
  const { rows } = await pool.query(
    'INSERT INTO plants (name, species, interval_days) VALUES ($1, $2, $3) RETURNING *',
    [name, species, interval]);
  res.status(201).json(rows[0]);
}));

// Bitkiyi sula
app.post('/api/plants/:id/water', wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!pool) {
    const p = memory.find(x => x.id === id);
    if (!p) return res.status(404).json({ error: 'Bitki bulunamadı.' });
    p.last_watered = new Date().toISOString();
    p.water_count++;
    return res.json(p);
  }
  const { rows } = await pool.query(
    'UPDATE plants SET last_watered = NOW(), water_count = water_count + 1 WHERE id = $1 RETURNING *', [id]);
  if (!rows.length) return res.status(404).json({ error: 'Bitki bulunamadı.' });
  res.json(rows[0]);
}));

// Bitkiyi sil
app.delete('/api/plants/:id', wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!pool) {
    memory = memory.filter(x => x.id !== id);
    return res.status(204).end();
  }
  await pool.query('DELETE FROM plants WHERE id = $1', [id]);
  res.status(204).end();
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Sunucuda bir hata oluştu. Biraz sonra tekrar dene.' });
});

const PORT = process.env.PORT || 3000;
initDb()
  .then(() => app.listen(PORT, () => console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor`)))
  .catch(err => { console.error('Veritabanına bağlanılamadı:', err.message); process.exit(1); });
