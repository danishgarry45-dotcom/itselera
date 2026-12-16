// database.mjs
// Lapis 3: basis data SQLite bawaan Node.js (node:sqlite).
// Berisi koneksi SQLite, hash password, CREATE TABLE untuk 10 tabel ITSelera,
// dan migrasi basis data lama. Data awal (seed) ada di seed.mjs.

import { DatabaseSync } from 'node:sqlite';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { existsSync, renameSync } from 'node:fs';

// Berkas .db disimpan di folder backend, apa pun folder tempat server dijalankan.
const lokasiDb = fileURLToPath(new URL('./itselera.db', import.meta.url));
// Nama lama (sebelum ganti nama jadi ITSelera): pindahkan berkasnya supaya data tidak hilang.
const lokasiLama = fileURLToPath(new URL('./kantinone.db', import.meta.url));
if (!existsSync(lokasiDb) && existsSync(lokasiLama)) renameSync(lokasiLama, lokasiDb);
export const db = new DatabaseSync(lokasiDb);
db.exec('PRAGMA foreign_keys = ON;');

// ─────────────────────────────────────────────
// Hash password (scrypt + salt, modul bawaan Node.js)
// Disimpan dengan format "salt:hash".
// ─────────────────────────────────────────────
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function cocokPassword(password, tersimpan) {
  const [salt, hash] = String(tersimpan).split(':');
  if (!salt || !hash) return false;
  const hitung = scryptSync(password, salt, 64);
  const asli = Buffer.from(hash, 'hex');
  return asli.length === hitung.length && timingSafeEqual(asli, hitung);
}

// ─────────────────────────────────────────────
// Struktur tabel (urutan mengikuti arah foreign key)
// ─────────────────────────────────────────────
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  nama TEXT NOT NULL,
  nrp TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('MAHASISWA', 'TENANT', 'ADMIN')),
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id),
  nama TEXT NOT NULL,
  lokasi TEXT,
  jam_buka TEXT,
  jam_tutup TEXT,
  status_buka INTEGER NOT NULL DEFAULT 1 CHECK (status_buka IN (0, 1)),
  kapasitas_paralel INTEGER NOT NULL DEFAULT 2 CHECK (kapasitas_paralel > 0),
  foto TEXT
);

CREATE TABLE IF NOT EXISTS menus (
  id INTEGER PRIMARY KEY,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id),
  nama TEXT NOT NULL,
  harga INTEGER NOT NULL CHECK (harga > 0),
  stok INTEGER NOT NULL DEFAULT 0 CHECK (stok >= 0),
  waktu_persiapan_menit INTEGER NOT NULL DEFAULT 5 CHECK (waktu_persiapan_menit > 0),
  tersedia INTEGER NOT NULL DEFAULT 1 CHECK (tersedia IN (0, 1)),
  deskripsi TEXT,
  foto TEXT,
  kategori TEXT NOT NULL DEFAULT 'Makanan'
);

-- Satu checkout = satu kali bayar QRIS oleh mahasiswa, bisa berisi pesanan dari beberapa tenant.
-- Biaya layanan Rp500 dibayar sekali per checkout dan menjadi pendapatan ITSelera.
CREATE TABLE IF NOT EXISTS checkouts (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  total_bayar INTEGER NOT NULL CHECK (total_bayar >= 0),
  biaya_layanan INTEGER NOT NULL DEFAULT 0 CHECK (biaya_layanan >= 0),
  status TEXT NOT NULL DEFAULT 'MENUNGGU_BAYAR' CHECK (status IN ('MENUNGGU_BAYAR', 'LUNAS', 'GAGAL', 'DIBATALKAN')),
  refund_layanan_order_id INTEGER,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  dibayar_pada TEXT
);

-- Satu order = satu tiket di satu tenant (nomor antrean, status, dan estimasi sendiri).
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  tenant_id INTEGER NOT NULL REFERENCES tenants(id),
  checkout_id INTEGER NOT NULL REFERENCES checkouts(id),
  nomor_antrean INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'MENUNGGU_BAYAR' CHECK (status IN
    ('MENUNGGU_BAYAR', 'DIBAYAR', 'DITERIMA', 'DIPROSES', 'SIAP', 'SELESAI', 'DIBATALKAN', 'DITOLAK')),
  total_harga INTEGER NOT NULL CHECK (total_harga >= 0),
  estimasi_menit INTEGER,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  menu_id INTEGER NOT NULL REFERENCES menus(id),
  jumlah INTEGER NOT NULL CHECK (jumlah BETWEEN 1 AND 10),
  harga_satuan INTEGER NOT NULL,
  catatan TEXT
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id),
  metode TEXT NOT NULL DEFAULT 'QRIS',
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'LUNAS', 'GAGAL', 'REFUND')),
  dibayar_pada TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Ulasan bintang 1-5: satu ulasan per pesanan yang sudah SELESAI, hanya oleh pembelinya.
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  tenant_id INTEGER NOT NULL REFERENCES tenants(id),
  bintang INTEGER NOT NULL CHECK (bintang BETWEEN 1 AND 5),
  komentar TEXT,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Chat per pesanan antara mahasiswa pembeli dan tenant.
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  pengirim_id INTEGER NOT NULL REFERENCES users(id),
  isi TEXT NOT NULL,
  dibaca INTEGER NOT NULL DEFAULT 0 CHECK (dibaca IN (0, 1)),
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_messages_order ON messages(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_tenant ON reviews(tenant_id);
`);

// ─────────────────────────────────────────────
// Migrasi untuk basis data lama, tanpa menghapus data
// ─────────────────────────────────────────────
const kolom = (tabel) => db.prepare(`PRAGMA table_info(${tabel})`).all().map((k) => k.name);

// NIM diganti NRP
if (kolom('users').includes('nim')) db.exec('ALTER TABLE users RENAME COLUMN nim TO nrp;');
// Foto dan deskripsi
if (!kolom('tenants').includes('foto')) db.exec('ALTER TABLE tenants ADD COLUMN foto TEXT;');
if (!kolom('menus').includes('deskripsi')) db.exec('ALTER TABLE menus ADD COLUMN deskripsi TEXT;');
if (!kolom('menus').includes('foto')) db.exec('ALTER TABLE menus ADD COLUMN foto TEXT;');
// Ganti nama aplikasi: akun demo lama ikut memakai domain baru.
db.exec("UPDATE users SET email = replace(email, '@kantinone.id', '@itselera.id') WHERE email LIKE '%@kantinone.id'");
if (!kolom('menus').includes('kategori')) db.exec("ALTER TABLE menus ADD COLUMN kategori TEXT NOT NULL DEFAULT 'Makanan';");

// Checkout multi-tenant: setiap pesanan lama dibungkus satu checkout, dan biaya layanan pindah ke checkout.
if (!kolom('orders').includes('checkout_id')) {
  db.exec('ALTER TABLE orders ADD COLUMN checkout_id INTEGER REFERENCES checkouts(id);');
  const adaBiaya = kolom('orders').includes('biaya_layanan');
  const lama = db.prepare(`SELECT o.id, o.user_id, o.total_harga, ${adaBiaya ? 'o.biaya_layanan' : '0 AS biaya_layanan'}, o.dibuat_pada,
      p.status AS bayar, p.dibayar_pada FROM orders o LEFT JOIN payments p ON p.order_id = o.id`).all();
  const tambah = db.prepare(`INSERT INTO checkouts (user_id, total_bayar, biaya_layanan, status, refund_layanan_order_id, dibuat_pada, dibayar_pada)
    VALUES (?, ?, ?, ?, ?, ?, ?)`);
  db.exec('BEGIN');
  for (const o of lama) {
    const status = { LUNAS: 'LUNAS', REFUND: 'LUNAS', GAGAL: 'GAGAL' }[o.bayar] ?? 'MENUNGGU_BAYAR';
    const c = tambah.run(o.user_id, o.total_harga, o.biaya_layanan, status, o.bayar === 'REFUND' ? o.id : null, o.dibuat_pada, o.dibayar_pada ?? null);
    db.prepare('UPDATE orders SET checkout_id = ?, total_harga = total_harga - ? WHERE id = ?').run(Number(c.lastInsertRowid), o.biaya_layanan, o.id);
  }
  db.exec('COMMIT');
  if (adaBiaya) db.exec('ALTER TABLE orders DROP COLUMN biaya_layanan;');
}
