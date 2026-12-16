// auth.mjs
// Login dan hak akses (aturan 14 sampai 18): daftar, masuk, keluar, dan middleware wajibLogin.
// Token sesi disimpan di tabel sessions, jadi pengguna tetap masuk walau backend di-restart.

import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { hashPassword, cocokPassword } from './database.mjs';
import { sql } from './sql.mjs';
import { galat, teks, POLA_EMAIL } from './bantu.mjs';
import { BIAYA_LAYANAN, BATAS_BAYAR_MENIT, JUMLAH_MAKS_PER_ITEM } from './aturan.mjs';

export const rute = Router();

// Ambil token dari header "Authorization: Bearer <token>", lalu cari penggunanya di tabel sessions.
export function penggunaDariToken(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  return token ? sql.cariSesi.get(token) ?? null : null;
}

// Middleware: wajib login, dan bila role diisi, role pengguna harus salah satunya.
export const wajibLogin = (...role) => (req, res, next) => {
  const user = penggunaDariToken(req);
  if (!user) return galat(res, 401, 'Silakan masuk dulu.');
  if (role.length && !role.includes(user.role)) return galat(res, 403, 'Akses ditolak untuk akun ini.');
  req.user = user;
  next();
};

export function buatSesi(userId) {
  const token = randomUUID();
  sql.tambahSesi.run(token, userId);
  return token;
}

rute.get('/', (req, res) => res.json({ pesan: 'API ITSelera aktif' }));

// Angka aturan yang perlu ditampilkan frontend (satu sumber kebenaran).
rute.get('/api/info', (req, res) => res.json({
  biaya_layanan_per: 'checkout',
  biaya_layanan: BIAYA_LAYANAN, batas_bayar_menit: BATAS_BAYAR_MENIT, jumlah_maks_per_item: JUMLAH_MAKS_PER_ITEM,
}));

rute.post('/api/auth/register', (req, res) => {
  const b = req.body ?? {};
  const nama = teks(b.nama), nrp = teks(b.nrp), email = teks(b.email).toLowerCase();
  const password = typeof b.password === 'string' ? b.password : '';
  if (!nama || !nrp || !email || !password) return galat(res, 400, 'Nama, NRP, email, dan password wajib diisi.');
  if (!/^\d{10}$/.test(nrp)) return galat(res, 400, 'NRP harus 10 digit angka.');
  if (!POLA_EMAIL.test(email)) return galat(res, 400, 'Format email tidak valid.');
  if (password.length < 6) return galat(res, 400, 'Password minimal 6 karakter.');
  if (b.konfirmasi !== undefined && b.konfirmasi !== password) return galat(res, 400, 'Konfirmasi password tidak cocok.');
  if (sql.userByEmail.get(email)) return galat(res, 409, 'Email sudah terdaftar.');
  if (sql.userByNrp.get(nrp)) return galat(res, 409, 'NRP sudah terdaftar.');

  // Aturan 18: pendaftaran publik selalu membuat akun MAHASISWA.
  const hasil = sql.tambahUser.run(nama, nrp, email, hashPassword(password), 'MAHASISWA');
  const token = buatSesi(Number(hasil.lastInsertRowid));
  res.status(201).json({ token, user: sql.cariSesi.get(token) });
});

rute.post('/api/auth/login', (req, res) => {
  const b = req.body ?? {};
  const identitas = teks(b.email).toLowerCase();
  const password = typeof b.password === 'string' ? b.password : '';
  if (!identitas || !password) return galat(res, 400, 'Email/NRP dan password wajib diisi.');
  const user = sql.userByLogin.get(identitas, identitas);
  if (!user || !cocokPassword(password, user.password)) return galat(res, 401, 'Email/NRP atau password salah.');
  const token = buatSesi(user.id);
  res.json({ token, user: sql.cariSesi.get(token) });
});

rute.get('/api/auth/me', wajibLogin(), (req, res) => res.json(req.user));

rute.post('/api/auth/logout', (req, res) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (token) sql.hapusSesi.run(token);
  res.status(204).end();
});
