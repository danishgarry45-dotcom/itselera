// rute/chat-ulasan.mjs
// Chat per pesanan (mahasiswa pembeli dengan tenant) dan ulasan bintang 1 sampai 5.

import { Router } from 'express';
import { db } from '../database.mjs';
import { sql } from '../sql.mjs';
import { galat, bilanganBulat, teks } from '../bantu.mjs';
import { STATUS_BOLEH_CHAT, ISI_PESAN_MAKS, KOMENTAR_MAKS } from '../aturan.mjs';
import { wajibLogin } from '../auth.mjs';
import { detailPesanan, bolehLihatPesanan } from '../pesanan.mjs';

export const rute = Router();

// ══════════════════════════════════════════════
// CHAT PESANAN (mahasiswa pembeli ⇄ tenant), seperti chat dengan driver di aplikasi ojek online
// ══════════════════════════════════════════════

rute.get('/api/orders/:id/messages', wajibLogin(), (req, res) => {
  const o = sql.orderById.get(Number(req.params.id));
  if (!o) return galat(res, 404, 'Pesanan tidak ditemukan.');
  if (!bolehLihatPesanan(o, req.user)) return galat(res, 403, 'Anda tidak berhak membuka chat pesanan ini.');
  // Pesan dari lawan bicara ditandai sudah dibaca (admin hanya melihat, tidak menandai).
  if (req.user.role !== 'ADMIN') {
    db.prepare('UPDATE messages SET dibaca = 1 WHERE order_id = ? AND pengirim_id != ? AND dibaca = 0').run(o.id, req.user.id);
  }
  const daftar = db.prepare(`SELECT m.id, m.isi, m.dibaca, m.dibuat_pada, m.pengirim_id, u.nama AS pengirim_nama, u.role AS pengirim_role
    FROM messages m JOIN users u ON u.id = m.pengirim_id WHERE m.order_id = ? ORDER BY m.id`).all(o.id);
  res.json({
    boleh_kirim: STATUS_BOLEH_CHAT.includes(o.status) && req.user.role !== 'ADMIN',
    status: o.status,
    pesan: daftar.map((m) => ({ ...m, dibaca: Boolean(m.dibaca), milik_saya: m.pengirim_id === req.user.id })),
  });
});

rute.post('/api/orders/:id/messages', wajibLogin('MAHASISWA', 'TENANT'), (req, res) => {
  const o = sql.orderById.get(Number(req.params.id));
  if (!o) return galat(res, 404, 'Pesanan tidak ditemukan.');
  if (!bolehLihatPesanan(o, req.user)) return galat(res, 403, 'Anda tidak berhak mengirim pesan di pesanan ini.');
  if (!STATUS_BOLEH_CHAT.includes(o.status)) {
    return galat(res, 400, o.status === 'MENUNGGU_BAYAR'
      ? 'Chat terbuka setelah pesanan dibayar.'
      : 'Pesanan sudah ditutup, chat tidak bisa dikirim lagi.');
  }
  const isi = teks(req.body?.isi);
  if (!isi) return galat(res, 400, 'Pesan tidak boleh kosong.');
  if (isi.length > ISI_PESAN_MAKS) return galat(res, 400, `Pesan maksimal ${ISI_PESAN_MAKS} karakter.`);
  const r = db.prepare('INSERT INTO messages (order_id, pengirim_id, isi) VALUES (?, ?, ?)').run(o.id, req.user.id, isi);
  const m = db.prepare(`SELECT m.id, m.isi, m.dibaca, m.dibuat_pada, m.pengirim_id, u.nama AS pengirim_nama, u.role AS pengirim_role
    FROM messages m JOIN users u ON u.id = m.pengirim_id WHERE m.id = ?`).get(Number(r.lastInsertRowid));
  res.status(201).json({ ...m, dibaca: false, milik_saya: true });
});

// ══════════════════════════════════════════════
// ULASAN BINTANG 1–5
// ══════════════════════════════════════════════
rute.post('/api/orders/:id/review', wajibLogin('MAHASISWA'), (req, res) => {
  const o = sql.orderById.get(Number(req.params.id));
  if (!o) return galat(res, 404, 'Pesanan tidak ditemukan.');
  if (o.user_id !== req.user.id) return galat(res, 403, 'Hanya pembeli pesanan ini yang bisa memberi ulasan.');
  if (o.status !== 'SELESAI') return galat(res, 400, 'Ulasan bisa diberikan setelah pesanan selesai diambil.');
  if (sql.ulasanPesanan.get(o.id)) return galat(res, 409, 'Pesanan ini sudah diulas.');
  const bintang = bilanganBulat(req.body?.bintang);
  if (Number.isNaN(bintang) || bintang < 1 || bintang > 5) return galat(res, 400, 'Bintang harus bilangan bulat 1 sampai 5.');
  const komentar = teks(req.body?.komentar);
  if (komentar.length > KOMENTAR_MAKS) return galat(res, 400, `Komentar maksimal ${KOMENTAR_MAKS} karakter.`);
  db.prepare('INSERT INTO reviews (order_id, user_id, tenant_id, bintang, komentar) VALUES (?, ?, ?, ?, ?)')
    .run(o.id, req.user.id, o.tenant_id, bintang, komentar || null);
  res.status(201).json(detailPesanan(o.id, req.user.id));
});

rute.get('/api/tenants/:id/reviews', (req, res) => {
  const t = sql.tenantById.get(Number(req.params.id));
  if (!t) return galat(res, 404, 'Tenant tidak ditemukan.');
  const ringkas = db.prepare(`SELECT ROUND(AVG(bintang), 1) AS rating, COUNT(*) AS jumlah,
      SUM(bintang = 5) AS b5, SUM(bintang = 4) AS b4, SUM(bintang = 3) AS b3, SUM(bintang = 2) AS b2, SUM(bintang = 1) AS b1
    FROM reviews WHERE tenant_id = ?`).get(t.id);
  // Nama pengulas disingkat (misalnya "Budi S."), supaya ulasan publik tidak memuat nama lengkap.
  const ulasan = db.prepare(`SELECT r.id, r.bintang, r.komentar, r.dibuat_pada, u.nama
    FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.tenant_id = ? ORDER BY r.id DESC LIMIT 20`).all(t.id)
    .map(({ nama, ...r }) => {
      const k = String(nama).trim().split(/\s+/);
      return { ...r, pengulas: k.length > 1 ? `${k[0]} ${k[1][0]}.` : k[0] };
    });
  res.json({ rating: ringkas.rating, jumlah: ringkas.jumlah,
    sebaran: [5, 4, 3, 2, 1].map((b) => ({ bintang: b, jumlah: ringkas[`b${b}`] ?? 0 })), ulasan });
});
