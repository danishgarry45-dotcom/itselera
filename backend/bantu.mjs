// bantu.mjs
// Fungsi bantu kecil yang dipakai semua file rute.

import { db } from './database.mjs';

// Kirim pesan galat dalam bentuk JSON { pesan }, misalnya galat(res, 400, 'Stok habis.').
export const galat = (res, kode, pesan) => res.status(kode).json({ pesan });

// Ubah masukan jadi bilangan bulat. Hasilnya NaN bila kosong, pecahan, atau bukan angka.
export const bilanganBulat = (v) => {
  if (v === '' || v === null || v === undefined || typeof v === 'boolean') return NaN;
  const n = Number(v);
  return Number.isInteger(n) ? n : NaN;
};

// Ambil teks tanpa spasi di awal dan akhir. Selain string dianggap teks kosong.
export const teks = (v) => (typeof v === 'string' ? v.trim() : '');

// Format jam JJ:MM dari 00:00 sampai 23:59.
export const POLA_JAM = /^([01]\d|2[0-3]):[0-5]\d$/;

// Pola email sederhana: ada teks, @, teks, titik, teks.
export const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Jalankan beberapa perintah SQL sebagai satu transaksi: semua berhasil, atau semua dibatalkan.
export function transaksi(fn) {
  db.exec('BEGIN');
  try {
    const hasil = fn();
    db.exec('COMMIT');
    return hasil;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
