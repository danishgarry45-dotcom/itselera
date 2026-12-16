// server.mjs
// Lapis 2: backend Express. Titik masuk backend: menyiapkan Express, memasang semua rute,
// lalu menjalankan API di port 3000. Frontend React memanggilnya dari port 5173.

import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import './database.mjs'; // membuat tabel dan migrasi
import './seed.mjs'; // data awal untuk demo
import { galat } from './bantu.mjs';
import { rute as ruteAuth } from './auth.mjs';
import { rute as ruteTenantMenu } from './rute/tenant-menu.mjs';
import { rute as rutePesanan } from './rute/pesanan.mjs';
import { rute as ruteChatUlasan } from './rute/chat-ulasan.mjs';
import { rute as ruteDasbor } from './rute/dasbor.mjs';

const app = express();

// Hanya frontend di port 5173 yang boleh memanggil API ini dari peramban.
app.use(cors({
  origin: ['http://127.0.0.1:5173', 'http://localhost:5173'],
}));
app.use(express.json({ limit: '4mb' })); // cukup untuk foto 2 MB dalam base64

// Foto hasil unggahan disajikan sebagai berkas statis, misalnya /uploads/abc.jpg.
app.use('/uploads', express.static(fileURLToPath(new URL('./uploads/', import.meta.url)), { maxAge: '7d' }));

// Pasang semua rute. Setiap file rute dipegang satu anggota tim.
app.use(ruteAuth);
app.use(ruteTenantMenu);
app.use(rutePesanan);
app.use(ruteChatUlasan);
app.use(ruteDasbor);

// ══════════════════════════════════════════════
// PENANGANAN GALAT
// ══════════════════════════════════════════════
app.use((req, res) => galat(res, 404, `Endpoint ${req.method} ${req.path} tidak ada.`));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return galat(res, 400, 'Body JSON tidak valid.');
  if (err.type === 'entity.too.large') return galat(res, 400, 'Ukuran foto maksimal 2 MB.');
  if (err.status === 400) return galat(res, 400, err.message);
  console.error(`[${req.method} ${req.originalUrl}]`, err);
  // Detail ikut dikirim supaya penyebabnya terlihat langsung di layar saat demo/debug.
  galat(res, 500, `Terjadi kesalahan di server: ${err.message}`);
});

app.listen(3000, '127.0.0.1', () => {
  console.log('API ITSelera aktif: http://127.0.0.1:3000');
});
