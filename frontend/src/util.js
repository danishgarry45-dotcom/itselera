// util.js
// Konstanta dan fungsi bantu yang dipakai banyak halaman.

import { useEffect, useRef } from 'react';

export const NAMA_APLIKASI = 'ITSelera';
export const LOKASI = 'Kantin Pusat ITS';
export const KATEGORI = ['Makanan', 'Minuman', 'Camilan'];
export const BIAYA_LAYANAN = 500; // sekali per checkout, sama dengan BIAYA_LAYANAN di backend (cek GET /api/info)
export const STOK_MENIPIS = 5;

export const LABEL_STATUS = {
  MENUNGGU_BAYAR: 'Menunggu bayar',
  DIBAYAR: 'Menunggu diterima',
  DITERIMA: 'Diterima',
  DIPROSES: 'Sedang dibuat',
  SIAP: 'Siap diambil',
  SELESAI: 'Selesai',
  DIBATALKAN: 'Dibatalkan',
  DITOLAK: 'Ditolak',
};

// Seberapa jauh pesanan berjalan, untuk bilah progres di tiket.
export const PROGRES_STATUS = { MENUNGGU_BAYAR: 5, DIBAYAR: 18, DITERIMA: 38, DIPROSES: 62, SIAP: 90, SELESAI: 100 };

// Nomor antrean bergaya "A-12": huruf menandai tenant, angka urut per hari.
export const kodeAntrean = (tenantId, nomor) =>
  `${String.fromCharCode(65 + ((Number(tenantId) - 1) % 26))}-${String(nomor).padStart(2, '0')}`;

// Angka dari masukan seperti "A-12" atau "12".
export const angkaAntrean = (teks) => {
  const m = String(teks ?? '').match(/(\d+)\s*$/);
  return m ? Number(m[1]) : NaN;
};

export const ribuan = (n) => (n >= 1000 ? `Rp${Math.round(n / 1000)}rb` : `Rp${n}`);

// Foto dari Wikimedia Commons (kredit di docs/KREDIT_FOTO.md).
export const fotoCommons = (namaBerkas, lebar = 1200) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(namaBerkas.replace(/ /g, '_'))}?width=${lebar}`;


// Menjalankan fungsi sekarang lalu setiap `ms` milidetik (polling, misalnya tiap 5 detik).
export function usePolling(fn, ms, deps = []) {
  const simpan = useRef(fn);
  useEffect(() => { simpan.current = fn; });
  useEffect(() => {
    simpan.current();
    const t = setInterval(() => simpan.current(), ms);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, ...deps]);
}

// Mengecilkan foto di peramban (maks. 1200 px, JPEG) sebelum diunggah, supaya di bawah 2 MB.
export function kecilkanFoto(berkas, maks = 1200) {
  return new Promise((selesai, gagal) => {
    if (!berkas.type.startsWith('image/')) { gagal(new Error('Berkas harus berupa gambar.')); return; }
    const url = URL.createObjectURL(berkas);
    const img = new Image();
    img.onload = () => {
      const skala = Math.min(1, maks / Math.max(img.width, img.height));
      const kanvas = document.createElement('canvas');
      kanvas.width = Math.round(img.width * skala);
      kanvas.height = Math.round(img.height * skala);
      kanvas.getContext('2d').drawImage(img, 0, 0, kanvas.width, kanvas.height);
      URL.revokeObjectURL(url);
      selesai(kanvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
    img.src = url;
  });
}
