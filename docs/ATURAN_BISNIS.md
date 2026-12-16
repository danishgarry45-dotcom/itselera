# Aturan bisnis ITSelera

Dokumen ini dipegang analis bisnis. Isinya: kasus yang diselesaikan, model biaya layanan, dan setiap aturan bisnis beserta letaknya di kode. Angka aturan dikumpulkan di `backend/aturan.mjs`, jadi mengubah angka cukup di satu tempat.

## Kasus

- **Klien:** pengelola Kantin Pusat ITS beserta tenant-tenantnya. **Pengguna akhir:** mahasiswa ITS.
- **Masalah:** antrean panjang di jam istirahat, waktu tunggu tidak pasti, tenant sulit mengatur urutan masak, dan pembayaran belum terintegrasi.
- **Solusi:** mahasiswa memesan dan membayar QRIS dari kelas, memantau nomor antrean dan estimasi, lalu datang ke kantin saat statusnya "Siap".

## Checkout multi-tenant dan biaya layanan

- Satu keranjang boleh berisi menu dari **banyak tenant** (tanpa batas). Satu checkout = satu pembayaran QRIS.
- Total bayar = subtotal semua tenant + **Rp500 biaya layanan, sekali per checkout** (pendapatan ITSelera, tampil sebagai baris terpisah). Nilainya dari `GET /api/info`.
- Setelah lunas, sistem membuat **satu tiket per tenant**. Tiap tiket punya nomor antrean, status, estimasi, chat, dan ulasan sendiri; tiap tenant hanya melihat dan memproses tiketnya sendiri.
- Saat checkout, menu yang stoknya kurang, nonaktif, atau tenantnya tutup **dilewati**; sisanya tetap dipesan dan mahasiswa diberi tahu menu mana yang dilewati.
- Bila satu tiket yang sudah dibayar ditolak/dibatalkan, dana tiket itu dikembalikan. Biaya layanan Rp500 **ikut dikembalikan sekali**, pada tiket pertama yang ditolak/dibatalkan di checkout itu.
- Di database: tabel baru `checkouts` (total_bayar, biaya_layanan, status, refund_layanan_order_id); `orders.checkout_id` menunjuk ke checkout; `orders.total_harga` sekarang = bagian tenant saja. Basis data lama otomatis dimigrasi (satu checkout per pesanan lama).
- Pendapatan tenant dan omzet admin dihitung **tanpa** biaya layanan; admin melihat pendapatan layanan terpisah.

## Alur status satu tiket

```
MENUNGGU_BAYAR ──bayar──▶ DIBAYAR ──tenant terima──▶ DITERIMA ──mulai masak──▶ DIPROSES ──▶ SIAP ──cocokkan nomor──▶ SELESAI
      │                      │                          │
      └─ waktu habis / gagal └─ tenant tolak (DITOLAK)  └─ mahasiswa batal (DIBATALKAN, sebelum DIPROSES)
         (DIBATALKAN)
```

## Daftar aturan bisnis

| No | Aturan | Respons bila dilanggar | Di kode |
| --- | --- | --- | --- |
| 1 | Jumlah melebihi stok atau menu tidak tersedia: menu itu dilewati saat checkout; bila tidak ada yang tersisa | 400 | `rute/pesanan.mjs` (POST /api/checkouts) dan `sql.kurangiStok` |
| 2 | Menu dari tenant tutup dilewati saat checkout | – / 400 | `rute/pesanan.mjs` (POST /api/checkouts) |
| 3 | Satu checkout boleh banyak tenant; satu tiket (pesanan) hanya untuk satu tenant | – | `pesanan.mjs` (`simpanCheckout`) |
| 4 | Jumlah per item 1–10 | 400 | `aturan.mjs` (`JUMLAH_MAKS_PER_ITEM`), `rute/pesanan.mjs` |
| 5 | Stok direservasi saat pesan, dikembalikan bila batal/ditolak/kedaluwarsa | – | `pesanan.mjs` (`simpanCheckout`, `kembalikanStok`) |
| 6 | Hanya pesanan DIBAYAR ke atas yang tampil di dasbor tenant | – | `rute/dasbor.mjs` (GET /api/tenant/orders), `rute/pesanan.mjs` |
| 7 | Status harus berurutan (DIBAYAR → DITERIMA → DIPROSES → SIAP → SELESAI) | 400 | `aturan.mjs` (`TRANSISI_TENANT`), `rute/pesanan.mjs` (PATCH status) |
| 8 | Mahasiswa hanya bisa batal sebelum DIPROSES | 400 | `aturan.mjs` (`BOLEH_DIBATALKAN`), `rute/pesanan.mjs` |
| 9 | Checkout tidak dibayar 5 menit → semua tiketnya DIBATALKAN, stok kembali | 400 saat bayar | `aturan.mjs` (`BATAS_BAYAR_MENIT`), `pesanan.mjs` (`batalkanYangKedaluwarsa`) |
| 10 | Tenant menolak tiket yang sudah dibayar → bagian tiket itu REFUND; biaya layanan Rp500 ikut dikembalikan sekali per checkout | – | `pesanan.mjs` (`akhiriPesanan`) |
| 11 | harga_satuan disalin saat pesan (snapshot) | – | `pesanan.mjs` (`simpanCheckout`, kolom `harga_satuan`) |
| 12 | Menu yang pernah dipesan tidak bisa dihapus, cukup dinonaktifkan | 409 | `rute/tenant-menu.mjs` (DELETE /api/menus/:id) |
| 13 | Nomor antrean berurutan per tenant per hari | – | `sql.nomorAntreanBerikut`, `pesanan.mjs` |
| 14–18 | Akses per role (belum login 401, role salah 403, pendaftaran selalu MAHASISWA) | 401 / 403 | `auth.mjs` (`wajibLogin`, register) |
| + | Serah pesanan (SELESAI) wajib mencocokkan nomor antrean pembeli | 400 | `rute/pesanan.mjs` (PATCH status, `verifikasi`) |
| + | Foto harus gambar JPG/PNG/WEBP maks. 2 MB; kategori harus Makanan/Minuman/Camilan | 400 | `rute/tenant-menu.mjs` (`validasiFoto`, `validasiMenu`), `aturan.mjs` (`KATEGORI_MENU`) |
| + | Chat hanya untuk pembeli dan tenant pesanan itu; hanya saat DIBAYAR sampai SIAP; isi 1–300 karakter | 403 / 400 | `rute/chat-ulasan.mjs`, `aturan.mjs` (`STATUS_BOLEH_CHAT`) |
| + | Ulasan hanya oleh pembeli, hanya pesanan SELESAI, bintang bilangan bulat 1–5, satu ulasan per pesanan | 403 / 400 / 409 | `rute/chat-ulasan.mjs` (POST review) |

Estimasi waktu = waktu persiapan pesanan ini (maks. 60 menit) + total waktu pesanan di depan ÷ kapasitas paralel, dihitung ulang setiap status berubah.
