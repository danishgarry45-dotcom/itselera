// rute/dasbor.mjs
// Angka untuk dasbor tenant (antrean dan rekap harian) dan dasbor admin
// (transaksi, omzet, pendapatan biaya layanan ITSelera).

import { Router } from 'express';
import { db } from '../database.mjs';
import { wajibLogin } from '../auth.mjs';
import { batalkanYangKedaluwarsa, detailPesanan } from '../pesanan.mjs';

export const rute = Router();

// ══════════════════════════════════════════════
// DASBOR TENANT
// ══════════════════════════════════════════════

// Aturan 6: hanya pesanan yang sudah dibayar yang tampil di dasbor tenant.
rute.get('/api/tenant/orders', wajibLogin('TENANT'), (req, res) => {
  batalkanYangKedaluwarsa();
  const ids = db.prepare(`SELECT id FROM orders WHERE tenant_id = ? AND status != 'MENUNGGU_BAYAR'
    AND NOT (status = 'DIBATALKAN' AND id IN (SELECT order_id FROM payments WHERE status = 'GAGAL'))
    AND (status IN ('DIBAYAR', 'DITERIMA', 'DIPROSES', 'SIAP') OR date(dibuat_pada) = date('now', 'localtime'))
    ORDER BY id`).all(req.user.tenant_id);
  res.json(ids.map(({ id }) => detailPesanan(id, req.user.id)));
});

// Rekap harian tenant
rute.get('/api/tenant/rekap', wajibLogin('TENANT'), (req, res) => {
  const tid = req.user.tenant_id;
  const ringkas = db.prepare(`SELECT
      COUNT(*) AS jumlah_pesanan,
      COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN 1 ELSE 0 END), 0) AS selesai,
      COALESCE(SUM(CASE WHEN status IN ('DIBAYAR', 'DITERIMA', 'DIPROSES', 'SIAP', 'SELESAI') THEN total_harga ELSE 0 END), 0) AS pendapatan
    FROM orders WHERE tenant_id = ? AND status NOT IN ('MENUNGGU_BAYAR')
      AND date(dibuat_pada) = date('now', 'localtime')`).get(tid);
  const terlaris = db.prepare(`SELECT m.nama, SUM(oi.jumlah) AS terjual FROM order_items oi
      JOIN orders o ON o.id = oi.order_id JOIN menus m ON m.id = oi.menu_id
    WHERE o.tenant_id = ? AND o.status IN ('DIBAYAR', 'DITERIMA', 'DIPROSES', 'SIAP', 'SELESAI')
      AND date(o.dibuat_pada) = date('now', 'localtime')
    GROUP BY m.id ORDER BY terjual DESC LIMIT 3`).all(tid);
  const ulasan = db.prepare('SELECT ROUND(AVG(bintang), 1) AS rating, COUNT(*) AS jumlah_ulasan FROM reviews WHERE tenant_id = ?').get(tid);
  res.json({ ...ringkas, ...ulasan, terlaris });
});

// ══════════════════════════════════════════════
// DASBOR ADMIN
// ══════════════════════════════════════════════
rute.get('/api/admin/orders', wajibLogin('ADMIN'), (req, res) => {
  batalkanYangKedaluwarsa();
  const rows = db.prepare(`SELECT o.id, o.tenant_id, o.checkout_id, o.nomor_antrean, o.status, o.total_harga, o.estimasi_menit, o.dibuat_pada,
      t.nama AS tenant_nama, u.nama AS pemesan_nama, u.nrp AS pemesan_nrp, p.status AS status_bayar
    FROM orders o JOIN tenants t ON t.id = o.tenant_id JOIN users u ON u.id = o.user_id
    LEFT JOIN payments p ON p.order_id = o.id
    ORDER BY o.id DESC LIMIT 200`).all();
  res.json(rows);
});

rute.get('/api/admin/ringkasan', wajibLogin('ADMIN'), (req, res) => {
  const hariIni = db.prepare(`SELECT
      COUNT(*) AS total_pesanan,
      COALESCE(SUM(CASE WHEN p.status = 'LUNAS' THEN 1 ELSE 0 END), 0) AS transaksi_lunas,
      COALESCE(SUM(CASE WHEN p.status = 'LUNAS' THEN o.total_harga ELSE 0 END), 0) AS omzet,
      COALESCE(SUM(CASE WHEN o.status IN ('DIBATALKAN', 'DITOLAK') THEN 1 ELSE 0 END), 0) AS batal_atau_ditolak,
      COALESCE(SUM(CASE WHEN p.status = 'REFUND' THEN 1 ELSE 0 END), 0) AS refund
    FROM orders o LEFT JOIN payments p ON p.order_id = o.id
    WHERE date(o.dibuat_pada) = date('now', 'localtime')`).get();
  const perTenant = db.prepare(`SELECT t.id, t.nama, t.status_buka,
      COALESCE(SUM(CASE WHEN o.status IN ('DIBAYAR', 'DITERIMA', 'DIPROSES') THEN 1 ELSE 0 END), 0) AS antrean_aktif,
      COALESCE(SUM(CASE WHEN p.status = 'LUNAS' AND date(o.dibuat_pada) = date('now', 'localtime') THEN o.total_harga ELSE 0 END), 0) AS omzet_hari_ini
    FROM tenants t LEFT JOIN orders o ON o.tenant_id = t.id LEFT JOIN payments p ON p.order_id = o.id
    GROUP BY t.id ORDER BY omzet_hari_ini DESC`).all()
    .map((t) => ({ ...t, status_buka: Boolean(t.status_buka) }));
  // Biaya layanan dihitung per checkout lunas yang belum dikembalikan (pendapatan ITSelera).
  const layanan = db.prepare(`SELECT COALESCE(SUM(biaya_layanan), 0) AS n, COUNT(*) AS checkout FROM checkouts
    WHERE status = 'LUNAS' AND refund_layanan_order_id IS NULL AND date(dibuat_pada) = date('now', 'localtime')`).get();
  res.json({ hari_ini: { ...hariIni, pendapatan_layanan: layanan.n, checkout_lunas: layanan.checkout }, per_tenant: perTenant });
});
