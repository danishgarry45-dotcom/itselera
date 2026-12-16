// pesanan.mjs
// Logika inti pesanan: simpan checkout, bayar, batalkan, kembalikan stok, dan hitung estimasi.
// Dipakai oleh rute/pesanan.mjs, rute/chat-ulasan.mjs, rute/dasbor.mjs, dan rute/tenant-menu.mjs.

import { sql } from './sql.mjs';
import { transaksi } from './bantu.mjs';
import { BIAYA_LAYANAN, BATAS_PERSIAPAN_MENIT, PESAN_STATUS } from './aturan.mjs';

// Mengembalikan stok yang direservasi saat pesanan dibuat (aturan 5 dan 9).
export function kembalikanStok(orderId) {
  for (const item of sql.itemPesanan.all(orderId)) sql.tambahStok.run(item.jumlah, item.menu_id);
}

// Membatalkan satu tiket: stok kembali, pembayaran GAGAL atau REFUND (aturan 10).
// Bila tiket yang sudah dibayar batal, biaya layanan checkout ikut dikembalikan, sekali saja.
export function akhiriPesanan(orderId, statusAkhir) {
  kembalikanStok(orderId);
  sql.ubahStatusOrder.run(statusAkhir, orderId);
  const bayar = sql.statusBayar.get(orderId);
  if (bayar?.status === 'LUNAS') {
    sql.ubahStatusBayar.run('REFUND', orderId);
    const o = sql.orderById.get(orderId);
    if (o?.checkout_id) sql.refundLayanan.run(orderId, o.checkout_id);
  } else if (bayar?.status === 'PENDING') sql.ubahStatusBayar.run('GAGAL', orderId);
}

// Membatalkan seluruh checkout yang belum dibayar (waktu habis, bayar gagal, atau dibatalkan mahasiswa).
export function akhiriCheckout(checkoutId, statusCheckout) {
  for (const o of sql.pesananCheckout.all(checkoutId)) {
    if (o.status === 'MENUNGGU_BAYAR') {
      akhiriPesanan(o.id, 'DIBATALKAN');
      hitungUlangEstimasi(o.tenant_id);
    }
  }
  sql.ubahStatusCheckout.run(statusCheckout, checkoutId);
}

// Aturan 9: checkout yang tidak dibayar dalam 5 menit otomatis dibatalkan, semua stok kembali.
export function batalkanYangKedaluwarsa() {
  for (const { id } of sql.kedaluwarsa.all()) {
    transaksi(() => akhiriCheckout(id, 'DIBATALKAN'));
  }
}
// Diperiksa otomatis setiap 30 detik, dan juga di awal setiap permintaan penting.
setInterval(batalkanYangKedaluwarsa, 30_000);

// Rumus estimasi (bagian 8.2 brief):
// estimasi = waktu persiapan pesanan ini + (total waktu pesanan di depan / kapasitas paralel)
function waktuPersiapanPesanan(orderId) {
  return Math.min(sql.waktuPersiapan.get(orderId).menit, BATAS_PERSIAPAN_MENIT);
}

export function hitungUlangEstimasi(tenantId) {
  const tenant = sql.tenantById.get(tenantId);
  if (!tenant) return;
  let bebanDiDepan = 0;
  for (const o of sql.antreanTenant.all(tenantId)) {
    const sendiri = waktuPersiapanPesanan(o.id);
    sql.ubahEstimasi.run(sendiri + Math.ceil(bebanDiDepan / tenant.kapasitas_paralel), o.id);
    bebanDiDepan += sendiri;
  }
}

// Detail satu tiket lengkap untuk tampilan: item, pesan status, posisi antrean, ulasan, dan jumlah chat.
export function detailPesanan(orderId, pembacaId = null) {
  const o = sql.orderById.get(orderId);
  if (!o) return null;
  const antrean = sql.antreanTenant.all(o.tenant_id);
  const posisi = antrean.findIndex((a) => a.id === o.id);
  let pesan = PESAN_STATUS[o.status];
  if (o.status === 'DIPROSES' && o.estimasi_menit) pesan = `Pesanan sedang dibuat, sekitar ${o.estimasi_menit} menit lagi.`;
  return {
    ...o,
    items: sql.itemPesanan.all(orderId),
    pesan_status: pesan,
    pesanan_di_depan: posisi > 0 ? posisi : 0,
    layanan_direfund_di_tiket_ini: o.refund_layanan_order_id === o.id,
    ulasan: sql.ulasanPesanan.get(orderId) ?? null,
    jumlah_pesan: sql.jumlahPesan.get(orderId).n,
    pesan_belum_dibaca: pembacaId ? sql.belumDibaca.get(orderId, pembacaId).n : 0,
  };
}

// Aturan 15: pesanan hanya boleh dilihat pemiliknya, tenantnya, atau admin.
export function bolehLihatPesanan(o, u) {
  return u.role === 'ADMIN' || (u.role === 'MAHASISWA' && o.user_id === u.id) ||
    (u.role === 'TENANT' && o.tenant_id === u.tenant_id);
}

// Buat pesanan (aturan 1, 2, 3, 4, 5, 11, 13, 14)
// Menyimpan satu checkout berisi satu tiket per tenant. grup = [{ tenant, siap: [{ menu, jumlah, catatan }] }]
export function simpanCheckout(userId, grup) {
  return transaksi(() => {
    // Aturan 5: stok direservasi saat checkout dibuat, dikembalikan jika batal.
    for (const { siap } of grup) {
      for (const s of siap) {
        const r = sql.kurangiStok.run(s.jumlah, s.menu.id, s.jumlah);
        if (r.changes === 0) throw Object.assign(new Error(`Stok ${s.menu.nama} tidak cukup.`), { status: 400 });
      }
    }
    const subtotalSemua = grup.reduce((t, g) => t + g.siap.reduce((x, s) => x + s.menu.harga * s.jumlah, 0), 0);
    const c = sql.tambahCheckout.run(userId, subtotalSemua + BIAYA_LAYANAN, BIAYA_LAYANAN);
    const checkoutId = Number(c.lastInsertRowid);
    const orderIds = [];
    for (const { tenant, siap } of grup) {
      const subtotal = siap.reduce((x, s) => x + s.menu.harga * s.jumlah, 0);
      const nomor = sql.nomorAntreanBerikut.get(tenant.id).n; // aturan 13: nomor antrean per tenant
      const o = sql.tambahOrder.run(userId, tenant.id, checkoutId, nomor, subtotal);
      const id = Number(o.lastInsertRowid);
      // Aturan 11: harga_satuan disalin (snapshot) dari harga menu saat ini.
      for (const s of siap) sql.tambahItem.run(id, s.menu.id, s.jumlah, s.menu.harga, s.catatan);
      sql.tambahPayment.run(id);
      orderIds.push(id);
    }
    return { checkoutId, orderIds };
  });
}

export function detailCheckout(checkoutId, pembacaId = null) {
  const c = sql.checkoutById.get(checkoutId);
  if (!c) return null;
  const pesanan = sql.pesananCheckout.all(checkoutId).map((o) => detailPesanan(o.id, pembacaId));
  const dikembalikanTiket = pesanan.filter((o) => o.status_bayar === 'REFUND').reduce((t, o) => t + o.total_harga, 0);
  return {
    ...c,
    subtotal: c.total_bayar - c.biaya_layanan,
    layanan_direfund: c.refund_layanan_order_id !== null,
    dana_dikembalikan: dikembalikanTiket + (c.refund_layanan_order_id !== null ? c.biaya_layanan : 0),
    pesanan,
  };
}

export const bolehLihatCheckout = (c, u) => u.role === 'ADMIN' || (u.role === 'MAHASISWA' && c.user_id === u.id);

// Simulasi pembayaran QRIS untuk seluruh checkout (semua tiket sekaligus).
export function bayarCheckout(c, hasil) {
  if (['DIBATALKAN', 'GAGAL'].includes(c.status)) {
    return { kode: 400, pesan: 'Checkout sudah dibatalkan (batas waktu bayar lewat atau pembayaran gagal).' };
  }
  if (c.status !== 'MENUNGGU_BAYAR') return { kode: 400, pesan: 'Checkout ini tidak sedang menunggu pembayaran.' };
  if (hasil === 'GAGAL') {
    transaksi(() => akhiriCheckout(c.id, 'GAGAL'));
    return { kode: 400, pesan: 'Pembayaran gagal. Semua tiket dibatalkan dan stok dikembalikan.' };
  }
  transaksi(() => {
    sql.checkoutLunas.run(c.id);
    for (const o of sql.pesananCheckout.all(c.id)) {
      if (o.status !== 'MENUNGGU_BAYAR') continue;
      sql.bayarLunas.run(o.id);
      sql.ubahStatusOrder.run('DIBAYAR', o.id);
      hitungUlangEstimasi(o.tenant_id);
    }
  });
  return null;
}
