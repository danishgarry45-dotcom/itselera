// sql.mjs
// Perintah SQL yang dipakai berulang, disiapkan sekali (db.prepare) supaya cepat dan aman dari SQL injection.
// Tanda ? diisi nilai saat dipanggil, misalnya sql.menuById.get(3).

import { db } from './database.mjs';
import { BATAS_BAYAR_MENIT } from './aturan.mjs';

export const sql = {
  userByLogin: db.prepare('SELECT * FROM users WHERE email = ? OR nrp = ?'),
  userByEmail: db.prepare('SELECT id FROM users WHERE email = ?'),
  userByNrp: db.prepare('SELECT id FROM users WHERE nrp = ?'),
  tambahUser: db.prepare('INSERT INTO users (nama, nrp, email, password, role) VALUES (?, ?, ?, ?, ?)'),
  tambahSesi: db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)'),
  hapusSesi: db.prepare('DELETE FROM sessions WHERE token = ?'),
  cariSesi: db.prepare(`
    SELECT u.id, u.nama, u.nrp, u.email, u.role, t.id AS tenant_id, t.nama AS tenant_nama
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    LEFT JOIN tenants t ON t.user_id = u.id
    WHERE s.token = ?`),

  semuaTenant: db.prepare(`
    SELECT t.*,
      (SELECT COUNT(*) FROM orders o
         WHERE o.tenant_id = t.id AND o.status IN ('DIBAYAR', 'DITERIMA', 'DIPROSES')) AS antrean_aktif,
      (SELECT COALESCE(SUM(m.waktu_persiapan_menit * oi.jumlah), 0)
         FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN menus m ON m.id = oi.menu_id
         WHERE o.tenant_id = t.id AND o.status IN ('DIBAYAR', 'DITERIMA', 'DIPROSES')) AS beban_menit,
      (SELECT COUNT(*) FROM menus m WHERE m.tenant_id = t.id) AS jumlah_menu,
      (SELECT ROUND(AVG(r.bintang), 1) FROM reviews r WHERE r.tenant_id = t.id) AS rating,
      (SELECT COUNT(*) FROM reviews r WHERE r.tenant_id = t.id) AS jumlah_ulasan
    FROM tenants t ORDER BY t.id`),
  tenantById: db.prepare('SELECT * FROM tenants WHERE id = ?'),
  tambahTenant: db.prepare(`INSERT INTO tenants
    (user_id, nama, lokasi, jam_buka, jam_tutup, status_buka, kapasitas_paralel, foto) VALUES (?, ?, ?, ?, ?, 1, ?, ?)`),
  ubahTenant: db.prepare(`UPDATE tenants SET nama = ?, lokasi = ?, jam_buka = ?, jam_tutup = ?,
    kapasitas_paralel = ?, foto = ? WHERE id = ?`),
  ubahStatusTenant: db.prepare('UPDATE tenants SET status_buka = ? WHERE id = ?'),

  semuaMenu: db.prepare(`SELECT m.*, t.nama AS tenant_nama FROM menus m
    JOIN tenants t ON t.id = m.tenant_id ORDER BY m.tenant_id, m.id`),
  menuTenant: db.prepare('SELECT * FROM menus WHERE tenant_id = ? ORDER BY id'),
  menuById: db.prepare('SELECT * FROM menus WHERE id = ?'),
  tambahMenu: db.prepare(`INSERT INTO menus
    (tenant_id, nama, harga, stok, waktu_persiapan_menit, tersedia, deskripsi, foto, kategori)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`),
  ubahMenu: db.prepare(`UPDATE menus SET nama = ?, harga = ?, stok = ?, waktu_persiapan_menit = ?, tersedia = ?,
    deskripsi = ?, foto = ?, kategori = ? WHERE id = ?`),
  hapusMenu: db.prepare('DELETE FROM menus WHERE id = ?'),
  menuDiPesananAktif: db.prepare(`SELECT COUNT(*) AS n FROM order_items oi JOIN orders o ON o.id = oi.order_id
    WHERE oi.menu_id = ? AND o.status NOT IN ('SELESAI', 'DIBATALKAN', 'DITOLAK')`),
  menuDiRiwayat: db.prepare('SELECT COUNT(*) AS n FROM order_items WHERE menu_id = ?'),
  kurangiStok: db.prepare('UPDATE menus SET stok = stok - ? WHERE id = ? AND stok >= ?'),
  tambahStok: db.prepare('UPDATE menus SET stok = stok + ? WHERE id = ?'),

  orderById: db.prepare(`SELECT o.*, t.nama AS tenant_nama, t.lokasi AS tenant_lokasi, t.foto AS tenant_foto,
      u.nama AS pemesan_nama, u.nrp AS pemesan_nrp, p.status AS status_bayar, p.dibayar_pada,
      c.total_bayar, c.biaya_layanan, c.status AS status_checkout, c.refund_layanan_order_id,
      (SELECT COUNT(*) FROM orders x WHERE x.checkout_id = o.checkout_id) AS jumlah_tiket,
      datetime(COALESCE(c.dibuat_pada, o.dibuat_pada), '+${BATAS_BAYAR_MENIT} minutes') AS batas_bayar
    FROM orders o
    JOIN tenants t ON t.id = o.tenant_id
    JOIN users u ON u.id = o.user_id
    LEFT JOIN payments p ON p.order_id = o.id
    LEFT JOIN checkouts c ON c.id = o.checkout_id
    WHERE o.id = ?`),
  checkoutById: db.prepare(`SELECT c.*, datetime(c.dibuat_pada, '+${BATAS_BAYAR_MENIT} minutes') AS batas_bayar
    FROM checkouts c WHERE c.id = ?`),
  tambahCheckout: db.prepare('INSERT INTO checkouts (user_id, total_bayar, biaya_layanan) VALUES (?, ?, ?)'),
  pesananCheckout: db.prepare('SELECT id, tenant_id, status, total_harga FROM orders WHERE checkout_id = ? ORDER BY id'),
  ubahStatusCheckout: db.prepare('UPDATE checkouts SET status = ? WHERE id = ?'),
  checkoutLunas: db.prepare("UPDATE checkouts SET status = 'LUNAS', dibayar_pada = datetime('now', 'localtime') WHERE id = ?"),
  kurangiTotalCheckout: db.prepare('UPDATE checkouts SET total_bayar = total_bayar - ? WHERE id = ?'),
  refundLayanan: db.prepare('UPDATE checkouts SET refund_layanan_order_id = ? WHERE id = ? AND refund_layanan_order_id IS NULL'),
  ulasanPesanan: db.prepare('SELECT id, bintang, komentar, dibuat_pada FROM reviews WHERE order_id = ?'),
  jumlahPesan: db.prepare('SELECT COUNT(*) AS n FROM messages WHERE order_id = ?'),
  belumDibaca: db.prepare('SELECT COUNT(*) AS n FROM messages WHERE order_id = ? AND pengirim_id != ? AND dibaca = 0'),
  itemPesanan: db.prepare(`SELECT oi.*, m.nama AS menu_nama, m.waktu_persiapan_menit, m.foto
    FROM order_items oi JOIN menus m ON m.id = oi.menu_id WHERE oi.order_id = ? ORDER BY oi.id`),
  nomorAntreanBerikut: db.prepare(`SELECT COALESCE(MAX(nomor_antrean), 0) + 1 AS n FROM orders
    WHERE tenant_id = ? AND date(dibuat_pada) = date('now', 'localtime')`),
  tambahOrder: db.prepare(`INSERT INTO orders (user_id, tenant_id, checkout_id, nomor_antrean, status, total_harga)
    VALUES (?, ?, ?, ?, 'MENUNGGU_BAYAR', ?)`),
  tambahItem: db.prepare(`INSERT INTO order_items (order_id, menu_id, jumlah, harga_satuan, catatan)
    VALUES (?, ?, ?, ?, ?)`),
  tambahPayment: db.prepare("INSERT INTO payments (order_id, metode, status) VALUES (?, 'QRIS', 'PENDING')"),
  ubahStatusOrder: db.prepare('UPDATE orders SET status = ? WHERE id = ?'),
  ubahEstimasi: db.prepare('UPDATE orders SET estimasi_menit = ? WHERE id = ?'),
  bayarLunas: db.prepare("UPDATE payments SET status = 'LUNAS', dibayar_pada = datetime('now', 'localtime') WHERE order_id = ?"),
  ubahStatusBayar: db.prepare('UPDATE payments SET status = ? WHERE order_id = ?'),
  statusBayar: db.prepare('SELECT status FROM payments WHERE order_id = ?'),
  kedaluwarsa: db.prepare(`SELECT id FROM checkouts WHERE status = 'MENUNGGU_BAYAR'
    AND dibuat_pada <= datetime('now', 'localtime', '-${BATAS_BAYAR_MENIT} minutes')`),
  antreanTenant: db.prepare(`SELECT o.id, o.status FROM orders o
    WHERE o.tenant_id = ? AND o.status IN ('DIBAYAR', 'DITERIMA', 'DIPROSES') ORDER BY o.id`),
  waktuPersiapan: db.prepare(`SELECT COALESCE(SUM(m.waktu_persiapan_menit * oi.jumlah), 0) AS menit
    FROM order_items oi JOIN menus m ON m.id = oi.menu_id WHERE oi.order_id = ?`),
};
