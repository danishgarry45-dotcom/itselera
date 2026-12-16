// rute/pesanan.mjs
// Endpoint checkout dan pesanan: buat checkout multi-tenant, bayar QRIS (simulasi),
// batalkan, lihat status, dan ubah status oleh tenant (aturan 1 sampai 16).

import { Router } from 'express';
import { db } from '../database.mjs';
import { sql } from '../sql.mjs';
import { galat, bilanganBulat, teks, transaksi } from '../bantu.mjs';
import { JUMLAH_MAKS_PER_ITEM, CATATAN_MAKS, TRANSISI_TENANT, BOLEH_DIBATALKAN } from '../aturan.mjs';
import { wajibLogin } from '../auth.mjs';
import {
  batalkanYangKedaluwarsa, simpanCheckout, detailCheckout, bolehLihatCheckout, bayarCheckout,
  akhiriPesanan, akhiriCheckout, hitungUlangEstimasi, detailPesanan, bolehLihatPesanan,
} from '../pesanan.mjs';

export const rute = Router();

// Checkout multi-tenant: satu keranjang, satu kali bayar, satu tiket per tenant.
// Menu yang stoknya kurang, nonaktif, atau tenantnya tutup dilewati; sisanya tetap dipesan.
rute.post('/api/checkouts', wajibLogin('MAHASISWA'), (req, res) => {
  batalkanYangKedaluwarsa();
  const items = req.body?.items;
  if (!Array.isArray(items) || items.length === 0) return galat(res, 400, 'Keranjang masih kosong.');
  const dipakai = new Set();
  const perTenant = new Map();
  const dilewati = [];
  for (const it of items) {
    const menu = sql.menuById.get(bilanganBulat(it?.menu_id));
    if (!menu) return galat(res, 400, 'Menu tidak ditemukan.');
    if (dipakai.has(menu.id)) return galat(res, 400, `${menu.nama} muncul dua kali. Gabungkan jumlahnya.`);
    dipakai.add(menu.id);
    const jumlah = bilanganBulat(it.jumlah);
    if (Number.isNaN(jumlah) || jumlah < 1 || jumlah > JUMLAH_MAKS_PER_ITEM) {
      return galat(res, 400, `Jumlah ${menu.nama} harus 1 sampai ${JUMLAH_MAKS_PER_ITEM}.`); // aturan 4
    }
    const catatan = teks(it.catatan);
    if (catatan.length > CATATAN_MAKS) return galat(res, 400, `Catatan maksimal ${CATATAN_MAKS} karakter.`);
    const tenant = sql.tenantById.get(menu.tenant_id);
    let alasan = null;
    if (!tenant.status_buka) alasan = `${tenant.nama} sedang tutup`; // aturan 2
    else if (!menu.tersedia) alasan = 'menu sedang tidak tersedia';
    else if (jumlah > menu.stok) alasan = menu.stok === 0 ? 'stok habis' : `stok tinggal ${menu.stok}`; // aturan 1
    if (alasan) { dilewati.push({ menu_id: menu.id, nama: menu.nama, tenant_nama: tenant.nama, jumlah, alasan }); continue; }
    if (!perTenant.has(tenant.id)) perTenant.set(tenant.id, { tenant, siap: [] });
    perTenant.get(tenant.id).siap.push({ menu, jumlah, catatan: catatan || null });
  }
  if (perTenant.size === 0) {
    return galat(res, 400, `Tidak ada menu yang bisa dipesan: ${dilewati.map((d) => `${d.nama} (${d.alasan})`).join(', ')}.`);
  }
  const { checkoutId } = simpanCheckout(req.user.id, [...perTenant.values()]);
  res.status(201).json({ ...detailCheckout(checkoutId, req.user.id), dilewati });
});

rute.get('/api/checkouts/:id', wajibLogin('MAHASISWA', 'ADMIN'), (req, res) => {
  batalkanYangKedaluwarsa();
  const c = sql.checkoutById.get(Number(req.params.id));
  if (!c) return galat(res, 404, 'Checkout tidak ditemukan.');
  if (!bolehLihatCheckout(c, req.user)) return galat(res, 403, 'Ini bukan checkout Anda.');
  res.json(detailCheckout(c.id, req.user.id));
});

rute.post('/api/checkouts/:id/pay', wajibLogin('MAHASISWA'), (req, res) => {
  batalkanYangKedaluwarsa();
  const c = sql.checkoutById.get(Number(req.params.id));
  if (!c) return galat(res, 404, 'Checkout tidak ditemukan.');
  if (c.user_id !== req.user.id) return galat(res, 403, 'Ini bukan checkout Anda.');
  const gagal = bayarCheckout(c, req.body?.hasil);
  if (gagal) return galat(res, gagal.kode, gagal.pesan);
  res.json(detailCheckout(c.id, req.user.id));
});

// Batalkan seluruh checkout sebelum dibayar.
rute.post('/api/checkouts/:id/cancel', wajibLogin('MAHASISWA'), (req, res) => {
  batalkanYangKedaluwarsa();
  const c = sql.checkoutById.get(Number(req.params.id));
  if (!c) return galat(res, 404, 'Checkout tidak ditemukan.');
  if (c.user_id !== req.user.id) return galat(res, 403, 'Ini bukan checkout Anda.');
  if (c.status !== 'MENUNGGU_BAYAR') return galat(res, 400, 'Checkout yang sudah dibayar dibatalkan per tiket.');
  transaksi(() => akhiriCheckout(c.id, 'DIBATALKAN'));
  res.json(detailCheckout(c.id, req.user.id));
});

// Pesanan satu tenant (dipertahankan untuk kompatibilitas): dibungkus satu checkout berisi satu tiket.
rute.post('/api/orders', wajibLogin('MAHASISWA'), (req, res) => {
  batalkanYangKedaluwarsa();
  const b = req.body ?? {};
  const tenant = sql.tenantById.get(bilanganBulat(b.tenant_id));
  if (!tenant) return galat(res, 404, 'Tenant tidak ditemukan.');
  if (!tenant.status_buka) return galat(res, 400, `${tenant.nama} sedang tutup. Pesanan tidak bisa dibuat.`);
  if (!Array.isArray(b.items) || b.items.length === 0) return galat(res, 400, 'Keranjang masih kosong.');

  const dipakai = new Set();
  const siap = [];
  for (const it of b.items) {
    const menu = sql.menuById.get(bilanganBulat(it?.menu_id));
    if (!menu) return galat(res, 400, 'Menu tidak ditemukan.');
    if (menu.tenant_id !== tenant.id) return galat(res, 400, 'Satu pesanan hanya boleh berisi menu dari satu tenant.');
    if (dipakai.has(menu.id)) return galat(res, 400, `${menu.nama} muncul dua kali. Gabungkan jumlahnya.`);
    dipakai.add(menu.id);
    const jumlah = bilanganBulat(it.jumlah);
    if (Number.isNaN(jumlah) || jumlah < 1 || jumlah > JUMLAH_MAKS_PER_ITEM) {
      return galat(res, 400, `Jumlah ${menu.nama} harus 1 sampai ${JUMLAH_MAKS_PER_ITEM}.`);
    }
    if (!menu.tersedia) return galat(res, 400, `${menu.nama} sedang tidak tersedia.`);
    if (jumlah > menu.stok) return galat(res, 400, `Stok ${menu.nama} tidak cukup (sisa ${menu.stok}).`);
    const catatan = teks(it.catatan);
    if (catatan.length > CATATAN_MAKS) return galat(res, 400, `Catatan maksimal ${CATATAN_MAKS} karakter.`);
    siap.push({ menu, jumlah, catatan: catatan || null });
  }

  const { orderIds } = simpanCheckout(req.user.id, [{ tenant, siap }]);
  const orderId = orderIds[0];
  res.status(201).json(detailPesanan(orderId));
});

// Riwayat pesanan milik mahasiswa yang sedang masuk
rute.get('/api/orders/saya', wajibLogin('MAHASISWA'), (req, res) => {
  batalkanYangKedaluwarsa();
  const ids = db.prepare('SELECT id FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  res.json(ids.map(({ id }) => detailPesanan(id, req.user.id)));
});

// Detail dan status pesanan (aturan 15: hanya pemilik, tenantnya, atau admin)
rute.get('/api/orders/:id', wajibLogin(), (req, res) => {
  batalkanYangKedaluwarsa();
  const o = detailPesanan(Number(req.params.id), req.user.id);
  if (!o) return galat(res, 404, 'Pesanan tidak ditemukan.');
  if (!bolehLihatPesanan(o, req.user)) return galat(res, 403, 'Anda tidak berhak melihat pesanan ini.');
  res.json(o);
});

// Simulasi pembayaran QRIS
rute.post('/api/orders/:id/pay', wajibLogin('MAHASISWA'), (req, res) => {
  batalkanYangKedaluwarsa();
  const o = sql.orderById.get(Number(req.params.id));
  if (!o) return galat(res, 404, 'Pesanan tidak ditemukan.');
  if (o.user_id !== req.user.id) return galat(res, 403, 'Ini bukan pesanan Anda.');
  const gagal = bayarCheckout(sql.checkoutById.get(o.checkout_id), req.body?.hasil);
  if (gagal) return galat(res, gagal.kode, gagal.pesan.replace('Checkout', 'Pesanan').replace('Semua tiket', 'Pesanan'));
  res.json(detailPesanan(o.id, req.user.id));
});

// Ubah status pesanan (aturan 7, 8, 10, 15, 16)
rute.patch('/api/orders/:id/status', wajibLogin('MAHASISWA', 'TENANT'), (req, res) => {
  batalkanYangKedaluwarsa();
  const o = sql.orderById.get(Number(req.params.id));
  if (!o) return galat(res, 404, 'Pesanan tidak ditemukan.');
  const tujuan = teks(req.body?.status).toUpperCase();
  const u = req.user;

  if (u.role === 'MAHASISWA') {
    if (o.user_id !== u.id) return galat(res, 403, 'Ini bukan pesanan Anda.');
    if (tujuan !== 'DIBATALKAN') return galat(res, 403, 'Mahasiswa hanya bisa membatalkan pesanan.');
    if (!BOLEH_DIBATALKAN.includes(o.status)) {
      return galat(res, 400, 'Pesanan sudah diproses tenant, tidak bisa dibatalkan.');
    }
    transaksi(() => {
      akhiriPesanan(o.id, 'DIBATALKAN');
      hitungUlangEstimasi(o.tenant_id);
      // Tiket yang belum dibayar keluar dari tagihan; bila semua tiket batal, checkout ikut batal.
      if (o.status === 'MENUNGGU_BAYAR') {
        sql.kurangiTotalCheckout.run(o.total_harga, o.checkout_id);
        if (sql.pesananCheckout.all(o.checkout_id).every((x) => x.status === 'DIBATALKAN')) sql.ubahStatusCheckout.run('DIBATALKAN', o.checkout_id);
      }
    });
    return res.json(detailPesanan(o.id, u.id));
  }

  // Tenant
  if (o.tenant_id !== u.tenant_id) return galat(res, 403, 'Pesanan ini milik tenant lain.');
  if (o.status === 'MENUNGGU_BAYAR') return galat(res, 400, 'Pesanan belum dibayar.'); // aturan 6
  const boleh = TRANSISI_TENANT[o.status] ?? [];
  if (!boleh.includes(tujuan)) {
    return galat(res, 400, `Transisi ${o.status} → ${tujuan || '(kosong)'} tidak valid.` +
      (boleh.length ? ` Langkah berikutnya: ${boleh.join(' atau ')}.` : ''));
  }
  if (tujuan === 'SELESAI' && bilanganBulat(req.body?.verifikasi) !== o.nomor_antrean) {
    return galat(res, 400, 'Nomor antrean yang ditunjukkan pembeli tidak cocok.');
  }
  transaksi(() => {
    if (tujuan === 'DITOLAK') akhiriPesanan(o.id, 'DITOLAK');
    else sql.ubahStatusOrder.run(tujuan, o.id);
    if (tujuan === 'SIAP' || tujuan === 'SELESAI') sql.ubahEstimasi.run(0, o.id);
    hitungUlangEstimasi(o.tenant_id);
  });
  res.json(detailPesanan(o.id));
});
