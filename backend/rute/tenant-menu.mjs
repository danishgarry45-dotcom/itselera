// rute/tenant-menu.mjs
// Endpoint foto, tenant, dan menu. Menu adalah tabel utama dengan CRUD penuh;
// tenant adalah tabel berelasi (satu tenant punya banyak menu).

import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, hashPassword } from '../database.mjs';
import { sql } from '../sql.mjs';
import { galat, bilanganBulat, teks, POLA_JAM, POLA_EMAIL, transaksi } from '../bantu.mjs';
import { KATEGORI_MENU } from '../aturan.mjs';
import { wajibLogin } from '../auth.mjs';
import { batalkanYangKedaluwarsa } from '../pesanan.mjs';

export const rute = Router();

// Foto yang diunggah tenant/admin disimpan di backend/uploads (disajikan server.mjs di /uploads).
export const FOLDER_UNGGAHAN = fileURLToPath(new URL('../uploads/', import.meta.url));
mkdirSync(FOLDER_UNGGAHAN, { recursive: true });

// ══════════════════════════════════════════════
// FOTO
// ══════════════════════════════════════════════
const MAKS_FOTO_BYTE = 2 * 1024 * 1024;
const JENIS_FOTO = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Foto boleh kosong, alamat http(s), atau berkas hasil unggah (/uploads/...).
function validasiFoto(v) {
  const foto = teks(v);
  if (!foto) return { nilai: null };
  if (foto.length > 500) return { galat: 'Alamat foto terlalu panjang.' };
  if (!/^https?:\/\/\S+$/i.test(foto) && !/^\/uploads\/[\w.-]+$/.test(foto)) {
    return { galat: 'Foto harus berupa alamat http(s) atau hasil unggahan.' };
  }
  return { nilai: foto };
}

// Unggah foto (data URL base64 dari peramban). Mengembalikan { url: '/uploads/...' }.
rute.post('/api/upload', wajibLogin('TENANT', 'ADMIN'), (req, res) => {
  const cocok = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(req.body?.dataUrl ?? '');
  if (!cocok) return galat(res, 400, 'Berkas harus berupa gambar.');
  const ekstensi = JENIS_FOTO[cocok[1]];
  if (!ekstensi) return galat(res, 400, 'Format foto harus JPG, PNG, atau WEBP.');
  const isi = Buffer.from(cocok[2], 'base64');
  if (isi.length > MAKS_FOTO_BYTE) return galat(res, 400, 'Ukuran foto maksimal 2 MB.');
  const namaBerkas = `${randomUUID()}.${ekstensi}`;
  writeFileSync(FOLDER_UNGGAHAN + namaBerkas, isi);
  res.status(201).json({ url: `/uploads/${namaBerkas}` });
});

// ══════════════════════════════════════════════
// TENANT
// ══════════════════════════════════════════════
const bentukTenant = (t) => ({
  ...t,
  status_buka: Boolean(t.status_buka),
  estimasi_tunggu_menit: t.beban_menit !== undefined ? Math.ceil(t.beban_menit / t.kapasitas_paralel) : undefined,
});

rute.get('/api/tenants', (req, res) => {
  batalkanYangKedaluwarsa();
  res.json(sql.semuaTenant.all().map(bentukTenant));
});

rute.get('/api/tenants/:id', (req, res) => {
  const t = sql.semuaTenant.all().find((x) => x.id === Number(req.params.id));
  if (!t) return galat(res, 404, 'Tenant tidak ditemukan.');
  res.json(bentukTenant(t));
});

rute.get('/api/tenants/:id/menus', (req, res) => {
  const t = sql.tenantById.get(Number(req.params.id));
  if (!t) return galat(res, 404, 'Tenant tidak ditemukan.');
  res.json(sql.menuTenant.all(t.id).map((m) => ({ ...m, tersedia: Boolean(m.tersedia) })));
});

function validasiTenant(b) {
  const nama = teks(b.nama);
  const kapasitas = bilanganBulat(b.kapasitas_paralel ?? 2);
  const jamBuka = teks(b.jam_buka), jamTutup = teks(b.jam_tutup);
  if (!nama) return { galat: 'Nama tenant wajib diisi.' };
  if (Number.isNaN(kapasitas) || kapasitas < 1 || kapasitas > 10) return { galat: 'Kapasitas paralel harus 1 sampai 10.' };
  if ((jamBuka && !POLA_JAM.test(jamBuka)) || (jamTutup && !POLA_JAM.test(jamTutup))) {
    return { galat: 'Jam harus berformat JJ:MM, misalnya 07:00.' };
  }
  const foto = validasiFoto(b.foto);
  if (foto.galat) return foto;
  return { nama, lokasi: teks(b.lokasi) || null, jamBuka: jamBuka || null, jamTutup: jamTutup || null, kapasitas, foto: foto.nilai };
}

// Aturan 17: hanya ADMIN yang mengelola data tenant.
rute.post('/api/tenants', wajibLogin('ADMIN'), (req, res) => {
  const b = req.body ?? {};
  const v = validasiTenant(b);
  if (v.galat) return galat(res, 400, v.galat);
  const email = teks(b.email).toLowerCase();
  const password = typeof b.password === 'string' ? b.password : '';
  if (!POLA_EMAIL.test(email)) return galat(res, 400, 'Email akun tenant tidak valid.');
  if (password.length < 6) return galat(res, 400, 'Password akun tenant minimal 6 karakter.');
  if (sql.userByEmail.get(email)) return galat(res, 409, 'Email sudah terdaftar.');

  const id = transaksi(() => {
    const akun = sql.tambahUser.run(v.nama, null, email, hashPassword(password), 'TENANT');
    const t = sql.tambahTenant.run(Number(akun.lastInsertRowid), v.nama, v.lokasi, v.jamBuka, v.jamTutup, v.kapasitas, v.foto);
    return Number(t.lastInsertRowid);
  });
  res.status(201).json(sql.tenantById.get(id));
});

rute.put('/api/tenants/:id', wajibLogin('ADMIN'), (req, res) => {
  const t = sql.tenantById.get(Number(req.params.id));
  if (!t) return galat(res, 404, 'Tenant tidak ditemukan.');
  const v = validasiTenant(req.body ?? {});
  if (v.galat) return galat(res, 400, v.galat);
  sql.ubahTenant.run(v.nama, v.lokasi, v.jamBuka, v.jamTutup, v.kapasitas, v.foto, t.id);
  res.json(sql.tenantById.get(t.id));
});

rute.delete('/api/tenants/:id', wajibLogin('ADMIN'), (req, res) => {
  const t = sql.tenantById.get(Number(req.params.id));
  if (!t) return galat(res, 404, 'Tenant tidak ditemukan.');
  const punyaPesanan = db.prepare('SELECT COUNT(*) AS n FROM orders WHERE tenant_id = ?').get(t.id).n;
  if (punyaPesanan) return galat(res, 409, 'Tenant sudah punya riwayat pesanan, tidak bisa dihapus. Tutup tenant saja.');
  transaksi(() => {
    db.prepare('DELETE FROM menus WHERE tenant_id = ?').run(t.id);
    db.prepare('DELETE FROM tenants WHERE id = ?').run(t.id);
    if (t.user_id) {
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(t.user_id);
      db.prepare('DELETE FROM users WHERE id = ?').run(t.user_id);
    }
  });
  res.status(204).end();
});

// Buka atau tutup toko: tenant pemilik atau admin.
rute.patch('/api/tenants/:id/status', wajibLogin('TENANT', 'ADMIN'), (req, res) => {
  const t = sql.tenantById.get(Number(req.params.id));
  if (!t) return galat(res, 404, 'Tenant tidak ditemukan.');
  if (req.user.role === 'TENANT' && req.user.tenant_id !== t.id) return galat(res, 403, 'Ini bukan tenant Anda.');
  const buka = req.body?.status_buka;
  if (typeof buka !== 'boolean') return galat(res, 400, 'status_buka harus true atau false.');
  sql.ubahStatusTenant.run(buka ? 1 : 0, t.id);
  res.json({ ...sql.tenantById.get(t.id), status_buka: buka });
});

// ══════════════════════════════════════════════
// MENU: CRUD TABEL UTAMA
// ══════════════════════════════════════════════
function validasiMenu(b) {
  const nama = teks(b.nama);
  const harga = bilanganBulat(b.harga);
  const stok = bilanganBulat(b.stok);
  const persiapan = bilanganBulat(b.waktu_persiapan_menit ?? 5);
  const tersedia = b.tersedia === undefined ? true : b.tersedia;
  if (!nama) return { galat: 'Nama menu wajib diisi.' };
  if (nama.length > 60) return { galat: 'Nama menu maksimal 60 karakter.' };
  if (Number.isNaN(harga) || harga <= 0) return { galat: 'Harga harus bilangan bulat lebih dari 0.' };
  if (Number.isNaN(stok) || stok < 0) return { galat: 'Stok harus bilangan bulat, minimal 0.' };
  if (Number.isNaN(persiapan) || persiapan < 1 || persiapan > 120) return { galat: 'Waktu persiapan harus 1 sampai 120 menit.' };
  if (typeof tersedia !== 'boolean') return { galat: 'Nilai tersedia harus true atau false.' };
  const deskripsi = teks(b.deskripsi);
  if (deskripsi.length > 160) return { galat: 'Deskripsi maksimal 160 karakter.' };
  const kategori = teks(b.kategori) || 'Makanan';
  if (!KATEGORI_MENU.includes(kategori)) return { galat: `Kategori harus salah satu dari: ${KATEGORI_MENU.join(', ')}.` };
  const foto = validasiFoto(b.foto);
  if (foto.galat) return foto;
  return { nama, harga, stok, persiapan, tersedia: tersedia ? 1 : 0, deskripsi: deskripsi || null, foto: foto.nilai, kategori };
}

const bentukMenu = (m) => ({ ...m, tersedia: Boolean(m.tersedia) });

// Read
rute.get('/api/menus', (req, res) => {
  const tenantId = req.query.tenant_id ? Number(req.query.tenant_id) : null;
  const semua = sql.semuaMenu.all().map(bentukMenu);
  res.json(tenantId ? semua.filter((m) => m.tenant_id === tenantId) : semua);
});

rute.get('/api/menus/:id', (req, res) => {
  const m = sql.menuById.get(Number(req.params.id));
  if (!m) return galat(res, 404, 'Menu tidak ditemukan.');
  res.json(bentukMenu(m));
});

// Create (aturan 16: tenant hanya menambah menu untuk tenantnya sendiri)
rute.post('/api/menus', wajibLogin('TENANT', 'ADMIN'), (req, res) => {
  const b = req.body ?? {};
  const v = validasiMenu(b);
  if (v.galat) return galat(res, 400, v.galat);
  const tenantId = req.user.role === 'TENANT' ? req.user.tenant_id : bilanganBulat(b.tenant_id);
  if (!sql.tenantById.get(tenantId)) return galat(res, 400, 'tenant_id tidak ada di tabel tenants.');
  const hasil = sql.tambahMenu.run(tenantId, v.nama, v.harga, v.stok, v.persiapan, v.tersedia, v.deskripsi, v.foto, v.kategori);
  res.status(201).json(bentukMenu(sql.menuById.get(Number(hasil.lastInsertRowid))));
});

// Update
rute.put('/api/menus/:id', wajibLogin('TENANT', 'ADMIN'), (req, res) => {
  const m = sql.menuById.get(Number(req.params.id));
  if (!m) return galat(res, 404, 'Menu tidak ditemukan.');
  if (req.user.role === 'TENANT' && m.tenant_id !== req.user.tenant_id) return galat(res, 403, 'Menu ini milik tenant lain.');
  const v = validasiMenu(req.body ?? {});
  if (v.galat) return galat(res, 400, v.galat);
  sql.ubahMenu.run(v.nama, v.harga, v.stok, v.persiapan, v.tersedia, v.deskripsi, v.foto, v.kategori, m.id);
  res.json(bentukMenu(sql.menuById.get(m.id)));
});

// Delete (aturan 12: menu yang dipakai pesanan tidak boleh dihapus, cukup dinonaktifkan)
rute.delete('/api/menus/:id', wajibLogin('TENANT', 'ADMIN'), (req, res) => {
  const m = sql.menuById.get(Number(req.params.id));
  if (!m) return galat(res, 404, 'Menu tidak ditemukan.');
  if (req.user.role === 'TENANT' && m.tenant_id !== req.user.tenant_id) return galat(res, 403, 'Menu ini milik tenant lain.');
  if (sql.menuDiPesananAktif.get(m.id).n > 0) {
    return galat(res, 409, 'Menu sedang dipakai pesanan aktif. Nonaktifkan saja.');
  }
  if (sql.menuDiRiwayat.get(m.id).n > 0) {
    return galat(res, 409, 'Menu sudah punya riwayat pesanan. Nonaktifkan saja agar riwayat tetap utuh.');
  }
  sql.hapusMenu.run(m.id);
  res.status(204).end();
});
