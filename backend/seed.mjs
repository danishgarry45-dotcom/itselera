// seed.mjs
// Data awal (seed) untuk demo: 1 admin, 1 mahasiswa, 4 tenant, dan 14 menu.
// Sengaja ada 1 menu berstok 0 (Nasi Pecel) dan 1 tenant tutup (Ayam Geprek) untuk demo aturan bisnis.

import { db, hashPassword } from './database.mjs';

// ─────────────────────────────────────────────
// Foto contoh dari Wikimedia Commons (berlisensi bebas, kredit di docs/KREDIT_FOTO.md).
// Butuh internet saat demo. Tenant bisa menggantinya dengan foto asli lewat Kelola Menu.
// ─────────────────────────────────────────────
const fotoCommons = (namaBerkas) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(namaBerkas.replace(/ /g, '_'))}?width=640`;

// [nama tenant, email akun, lokasi, buka, tutup, status_buka, kapasitas, foto sampul, daftar menu]
// menu: [nama, harga, stok, waktu persiapan menit, tersedia, deskripsi, berkas foto, kategori]
const DATA_TENANT = [
  ['Dapur Nusantara', 'tenant1@itselera.id', 'Kantin Pusat, lapak 1', '07:00', '16:00', 1, 3, 'Nasi goreng istimewa.JPG', [
    ['Nasi Goreng', 15000, 20, 6, 1, 'Nasi goreng kecap dengan telur, kerupuk, dan acar.', 'Nasi goreng on a brown table.jpg', 'Makanan'],
    ['Soto Ayam', 18000, 15, 5, 1, 'Kuah kuning bening, suwiran ayam, soun, dan telur rebus.', 'Soto ayam.JPG', 'Makanan'],
    ['Nasi Pecel', 12000, 0, 4, 1, 'Sayur rebus dengan bumbu kacang, tempe, dan rempeyek.', 'Nasi Pecel Surabaya.jpg', 'Makanan'], // stok 0 untuk demo
    ['Nasi Rawon', 20000, 10, 5, 1, 'Daging sapi berkuah kluwek, tauge pendek, dan sambal.', 'Rawon, Kedai Juragan, BG Junction, 2025 (02).jpg', 'Makanan'],
  ]],
  ['Mie & Bakso Mas Joko', 'tenant2@itselera.id', 'Kantin Pusat, lapak 2', '08:00', '17:00', 1, 2, 'Mi ayam pangsit keliling.JPG', [
    ['Mie Ayam', 12000, 25, 5, 1, 'Mie kenyal, ayam kecap, dan sawi hijau.', 'Mie ayam (Dumai).jpg', 'Makanan'],
    ['Bakso Urat', 15000, 20, 5, 1, 'Lima butir bakso urat dengan kuah kaldu sapi.', 'Bakso in bowl on blue table.jpg', 'Makanan'],
    ['Mie Ayam Bakso', 17000, 12, 6, 1, 'Mie ayam lengkap dengan bakso dan telur.', 'Mie Ayam Ekstra Telur Bakso.jpg', 'Makanan'],
    ['Pangsit Goreng', 8000, 30, 3, 1, 'Lima pangsit goreng renyah isi ayam.', 'Pangsit Goreng GM.jpg', 'Camilan'],
  ]],
  ['Es & Jus Segar', 'tenant3@itselera.id', 'Kantin Pusat, lapak 5', '07:30', '17:00', 1, 2, 'Liang Teh.jpg', [
    ['Es Teh', 5000, 50, 1, 1, 'Teh melati manis dengan es batu.', 'Es Teh Waroeng Mbok Marni Penumping.jpg', 'Minuman'],
    ['Jus Jeruk', 8000, 30, 3, 1, 'Jeruk peras segar tanpa pengawet.', 'Orange Juice (13638538444).jpg', 'Minuman'],
    ['Jus Alpukat', 12000, 15, 4, 1, 'Alpukat mentega dengan susu cokelat.', 'Jus alpukat Bandung.JPG', 'Minuman'],
    ['Es Kopi Susu', 10000, 20, 3, 1, 'Espresso, susu segar, dan gula aren.', 'Es kopi susu kekinian di Yogyakarta, Indonesia.jpg', 'Minuman'],
  ]],
  ['Ayam Geprek Sambal Ijo', 'tenant4@itselera.id', 'Kantin Pusat, lapak 7', '10:00', '15:00', 0, 2, 'Ayam penyet.JPG', [
    ['Ayam Geprek', 16000, 20, 7, 1, 'Ayam goreng tepung digeprek dengan sambal ijo.', 'Ayam Geprek Uyat.jpg', 'Makanan'], // tenant tutup untuk demo
    ['Ayam Geprek Keju', 20000, 10, 8, 1, 'Ayam geprek dengan lelehan keju mozarella.', 'Ayam penyet keju mozarella.jpg', 'Makanan'],
  ]],
];

// ─────────────────────────────────────────────
// Data awal: hanya diisi bila tabel users masih kosong,
// supaya data tidak berlipat setiap server di-restart.
// ─────────────────────────────────────────────
const jumlahUser = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;

if (jumlahUser === 0) {
  const tambahUser = db.prepare(
    'INSERT INTO users (nama, nrp, email, password, role) VALUES (?, ?, ?, ?, ?)');
  const tambahTenant = db.prepare(`INSERT INTO tenants
    (user_id, nama, lokasi, jam_buka, jam_tutup, status_buka, kapasitas_paralel, foto)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const tambahMenu = db.prepare(`INSERT INTO menus
    (tenant_id, nama, harga, stok, waktu_persiapan_menit, tersedia, deskripsi, foto, kategori) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  db.exec('BEGIN');
  try {
    tambahUser.run('Admin Kantin Pusat', null, 'admin@itselera.id', hashPassword('admin123'), 'ADMIN');
    tambahUser.run('Budi Santoso', '5056241099', 'budi@student.its.ac.id', hashPassword('mhs123'), 'MAHASISWA');

    for (const [nama, email, lokasi, buka, tutup, statusBuka, kapasitas, sampul, menus] of DATA_TENANT) {
      const akun = tambahUser.run(nama, null, email, hashPassword('tenant123'), 'TENANT');
      const tenant = tambahTenant.run(Number(akun.lastInsertRowid), nama, lokasi, buka, tutup, statusBuka, kapasitas, fotoCommons(sampul));
      for (const [namaMenu, harga, stok, persiapan, tersedia, deskripsi, foto, kategori] of menus) {
        tambahMenu.run(Number(tenant.lastInsertRowid), namaMenu, harga, stok, persiapan, tersedia, deskripsi, fotoCommons(foto), kategori);
      }
    }
    db.exec('COMMIT');
    console.log('Data awal ITSelera dibuat.');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
} else {
  // Basis data lama tanpa foto: isi foto dan deskripsi contoh untuk data awal yang masih kosong.
  const isiTenant = db.prepare('UPDATE tenants SET foto = ? WHERE nama = ? AND foto IS NULL');
  const isiMenu = db.prepare(`UPDATE menus SET foto = COALESCE(foto, ?), deskripsi = COALESCE(deskripsi, ?), kategori = ?
    WHERE nama = ? AND tenant_id = (SELECT id FROM tenants WHERE nama = ?)`);
  for (const [nama, , , , , , , sampul, menus] of DATA_TENANT) {
    isiTenant.run(fotoCommons(sampul), nama);
    for (const [namaMenu, , , , , deskripsi, foto, kategori] of menus) isiMenu.run(fotoCommons(foto), deskripsi, kategori, namaMenu, nama);
  }
}
