// aturan.mjs
// Semua angka dan daftar aturan bisnis ITSelera dikumpulkan di satu file.
// Ubah nilainya di sini, maka backend dan tampilan (lewat GET /api/info) ikut berubah.

export const BATAS_BAYAR_MENIT = 5;      // aturan 9: checkout harus dibayar dalam 5 menit
export const JUMLAH_MAKS_PER_ITEM = 10;  // aturan 4: maksimal 10 porsi per menu dalam satu checkout
export const BATAS_PERSIAPAN_MENIT = 60; // batas wajar estimasi waktu masak satu tiket
export const BIAYA_LAYANAN = 500;        // model bisnis: Rp500 sekali per checkout, dibayar mahasiswa, pendapatan ITSelera

// Aturan 7: urutan status yang boleh dilakukan tenant (tidak boleh melompat).
export const TRANSISI_TENANT = {
  DIBAYAR: ['DITERIMA', 'DITOLAK'],
  DITERIMA: ['DIPROSES'],
  DIPROSES: ['SIAP'],
  SIAP: ['SELESAI'],
};

// Aturan 8: mahasiswa hanya boleh membatalkan sebelum pesanan dimasak (DIPROSES).
export const BOLEH_DIBATALKAN = ['MENUNGGU_BAYAR', 'DIBAYAR', 'DITERIMA'];

// Pesan yang tampil di halaman status mahasiswa untuk setiap status.
export const PESAN_STATUS = {
  MENUNGGU_BAYAR: `Selesaikan pembayaran dalam ${BATAS_BAYAR_MENIT} menit.`,
  DIBAYAR: 'Pembayaran berhasil, menunggu tenant menerima pesanan.',
  DITERIMA: 'Pesanan diterima. Nomor antrean dan estimasi sudah tampil.',
  DIPROSES: 'Pesanan sedang dibuat.',
  SIAP: 'Pesanan siap diambil. Tunjukkan nomor antrean ke tenant.',
  SELESAI: 'Terima kasih, selamat makan!',
  DIBATALKAN: 'Pesanan dibatalkan. Dana dikembalikan jika sudah membayar.',
  DITOLAK: 'Pesanan ditolak tenant. Dana dikembalikan.',
};

// Kategori menu yang boleh dipilih tenant.
export const KATEGORI_MENU = ['Makanan', 'Minuman', 'Camilan'];

// Chat hanya terbuka sejak pesanan dibayar sampai siap diambil.
export const STATUS_BOLEH_CHAT = ['DIBAYAR', 'DITERIMA', 'DIPROSES', 'SIAP'];
export const ISI_PESAN_MAKS = 300;   // panjang maksimal satu pesan chat
export const KOMENTAR_MAKS = 200;    // panjang maksimal komentar ulasan
export const CATATAN_MAKS = 100;     // panjang maksimal catatan per menu di keranjang
