// components.jsx
// Komponen kecil yang dipakai di banyak halaman: logo, ikon, foto, chip, modal, dsb.

import { useEffect, useState } from 'react';
import { alamatFoto, api, angkaRating } from './api.js';
import { LABEL_STATUS, kecilkanFoto } from './util.js';

// ── Ikon garis (24×24), mengikuti set ikon referensi UI ──
const PATH = {
  cari: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  lonceng: <><path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 21h4" /></>,
  scan: <><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path d="M4 12h16" /></>,
  lokasi: <><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  kanan: <path d="M9 6l6 6-6 6" />,
  bawah: <path d="M6 9l6 6 6-6" />,
  kembali: <path d="M15 6l-6 6 6 6" />,
  beranda: <path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  struk: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  akun: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  jam: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  mangkuk: <><path d="M3 11h18a9 9 0 0 1-18 0z" /><path d="M8 7c1-1 3-1 4 0s3 1 4 0" /></>,
  gelas: <><path d="M6 8h12l-1.5 13h-9z" /><path d="M5 8h14M13 8l2-5" /></>,
  kue: <><circle cx="12" cy="12" r="9" /><path d="M9 9h.01M15 11h.01M10 15h.01" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></>,
  tambah: <path d="M12 5v14M5 12h14" />,
  kurang: <path d="M5 12h14" />,
  centang: <path d="M5 12l5 5 9-10" />,
  tas: <><path d="M5 8h14l-1.3 12.1a1 1 0 0 1-1 .9H7.3a1 1 0 0 1-1-.9z" /><path d="M9 8a3 3 0 0 1 6 0" /></>,
  mata: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  edit: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  hapus: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  grafik: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  keluar: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></>,
  silang: <path d="M6 6l12 12M18 6L6 18" />,
  api: <path d="M12 21c4 0 7-2.7 7-6.5 0-3.5-2.5-5.5-4-8-1 2-2 3-3.5 3.5C11 8 10.5 5 11 3 7.5 5 5 9 5 14.5 5 18.3 8 21 12 21z" />,
  kilat: <path d="M13 3L5 13h6l-1 8 8-10h-6z" />,
  toko: <path d="M4 9l1.5-5h13L20 9M4 9h16v11H4zM4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M10 20v-5h4v5" />,
  surat: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  gembok: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  uang: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M7 9.5v.01M17 14.5v.01" /></>,
  panah: <path d="M5 12h14M13 6l6 6-6 6" />,
  foto: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" /></>,
  kartu: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 15h4" /></>,
  transaksi: <><path d="M4 8h14l-3-3" /><path d="M20 16H6l3 3" /></>,
  chat: <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 10h8M8 13h5" />,
  kirim: <path d="M4 12l16-8-6 16-3-6zM11 14l9-10" />,
  bintang: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
};

export function Ikon({ nama, ukuran = 20, tebal = 2, className = '', style }) {
  return (
    <svg className={`ic ${className}`} width={ukuran} height={ukuran} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={tebal} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      {PATH[nama]}
    </svg>
  );
}

// ── Logo ITSelera (dari referensi UI tim): ikon mangkuk-lotus + tulisan "ITSelera" ──
const WARNA_MARK = {
  terang: { bg: '#2D1FB3', p: '#FFD633', p2: '#FFE680', rim: '#6CC4EC', bowl: '#fff' },
  gelap: { bg: '#FFD633', p: '#2D1FB3', p2: '#5B50D6', rim: '#fff', bowl: '#2D1FB3' },
  putih: { bg: '#fff', p: '#FFD633', p2: '#FFE680', rim: '#6CC4EC', bowl: '#2D1FB3' },
};

export function MarkITSelera({ ukuran = 40, varian = 'terang', label = 'ITSelera' }) {
  const w = WARNA_MARK[varian];
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 64 64" role="img" aria-label={label}>
      <rect width="64" height="64" rx="19" fill={w.bg} />
      <path d="M30 31c-8.5-1-13.5-7.5-13.5-15.5 7.5 1.4 12.5 6.6 13.5 15.5z" fill={w.p2} />
      <path d="M34 31c8.5-1 13.5-7.5 13.5-15.5-7.5 1.4-12.5 6.6-13.5 15.5z" fill={w.p2} />
      <path d="M32 31.5c-6.5-5.5-6.5-15 0-23 6.5 8 6.5 17.5 0 23z" fill={w.p} />
      <rect x="9" y="32" width="46" height="5" rx="2.5" fill={w.rim} />
      <path d="M12 38h40c-1.6 9.6-9.6 16-20 16s-18.4-6.4-20-16z" fill={w.bowl} />
    </svg>
  );
}

function Wordmark({ lebar = 120, gelap }) {
  const its = gelap ? '#FFD633' : '#2D1FB3';
  const sisa = gelap ? '#fff' : '#15124F';
  const senyum = gelap ? '#6CC4EC' : '#FFD633';
  return (
    <svg width={lebar} height={lebar * 0.29} viewBox="-5 6 282 82" aria-hidden="true">
      <g fill="none" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round">
        <g stroke={its}>
          <path d="M4 16V60" />
          <path transform="translate(15 0)" d="M4 16H34M19 16V60" />
          <path transform="translate(61 0)" d="M30 24C26 17 20 16 17 16C8 16 4 21 4 27C4 34 11 36 17 38C25 40 31 43 31 50C31 56 26 60 17 60C10 60 5 57 3 52" />
        </g>
        <g stroke={sisa}>
          <path transform="translate(104 0)" d="M4 45H32C32 36 26 30 18 30C9 30 3 37 3 45C3 54 9 60 18 60C23 60 28 58 31 54" />
          <path transform="translate(147 0)" d="M4 12V60" />
          <path transform="translate(162 0)" d="M4 45H32C32 36 26 30 18 30C9 30 3 37 3 45C3 54 9 60 18 60C23 60 28 58 31 54" />
          <path transform="translate(205 0)" d="M4 30V60M4 42C4 34 10 30 19 30" />
          <path transform="translate(234 0)" d="M33 30V60M33 45C33 36 27 30 18 30C9 30 3 37 3 45C3 54 9 60 18 60C27 60 33 54 33 45" />
        </g>
        <path d="M112 75C152 85 222 85 264 72" stroke={senyum} strokeWidth="6" />
      </g>
    </svg>
  );
}

export function Logo({ ukuran = 38, gelap = false }) {
  return (
    <span className="logo">
      <MarkITSelera ukuran={ukuran} varian={gelap ? 'gelap' : 'terang'} />
      <Wordmark lebar={ukuran * 2.65} gelap={gelap} />
    </span>
  );
}

// Lambang ITS (berkas frontend/public/logo-its.png) di dalam lingkaran putih.
export function LogoITS({ ukuran = 26 }) {
  return (
    <span className="its-b" style={{ width: ukuran + 8, height: ukuran + 8 }}>
      <img src="/logo-its.png" alt="Logo ITS" width={ukuran} height={ukuran} />
    </span>
  );
}

export function ChipKampus({ teks = 'Kantin Pusat ITS', children }) {
  return (
    <span className="chip-kampus"><LogoITS ukuran={20} />{teks}{children}</span>
  );
}

// Ornamen roda gigi (dari logo ITS) untuk latar header.
export function Gear({ ukuran = 240, className = '', style }) {
  return (
    <svg className={`gear ${className}`} width={ukuran} height={ukuran} viewBox="0 0 200 200" aria-hidden="true" style={style}>
      <circle cx="100" cy="100" r="84" fill="none" stroke="currentColor" strokeWidth="24" strokeDasharray="33 32.97" />
      <circle cx="100" cy="100" r="66" fill="none" stroke="currentColor" strokeWidth="16" />
    </svg>
  );
}

// ── Foto dengan cadangan bila kosong atau gagal dimuat (misalnya tanpa internet) ──
const IKON_KATEGORI = { Makanan: 'mangkuk', Minuman: 'gelas', Camilan: 'kue' };

export function Foto({ src, alt = '', className = '', kategori }) {
  const [urlGagal, setUrlGagal] = useState(null);
  const url = alamatFoto(src);
  if (!url || urlGagal === url) {
    return (
      <span className={`foto foto-kosong k-${kategori ?? 'Makanan'} ${className}`} role="img" aria-label={alt}>
        <Ikon nama={IKON_KATEGORI[kategori] ?? 'mangkuk'} ukuran={28} tebal={1.7} />
      </span>
    );
  }
  return <img className={`foto ${className}`} src={url} alt={alt} loading="lazy" onError={() => setUrlGagal(url)} />;
}

export function Chip({ jenis = 'gr', children, className = '' }) {
  return <span className={`chip c-${jenis} ${className}`}>{children}</span>;
}

const JENIS_STATUS = {
  MENUNGGU_BAYAR: 'lo', DIBAYAR: 'in', DITERIMA: 'in', DIPROSES: 'lo', SIAP: 'ok', SELESAI: 'ok', DIBATALKAN: 'bad', DITOLAK: 'bad',
};
export function StatusChip({ status }) {
  return <Chip jenis={JENIS_STATUS[status]}>{LABEL_STATUS[status] ?? status}</Chip>;
}

export function ChipBuka({ buka }) {
  return <Chip jenis={buka ? 'ok' : 'bad'}>{buka ? 'Buka' : 'Tutup'}</Chip>;
}

// Kotak pesan: tipe "galat" (merah, pesan dari backend), "info" (hijau), atau "kuning".
export function Pesan({ tipe = 'galat', children, onTutup }) {
  if (!children) return null;
  return (
    <div className={`pesan pesan-${tipe}`} role={tipe === 'galat' ? 'alert' : 'status'}>
      <Ikon nama={tipe === 'galat' ? 'info' : tipe === 'info' ? 'centang' : 'info'} ukuran={18} />
      <span>{children}</span>
      {onTutup && <button type="button" className="pesan-tutup" onClick={onTutup} aria-label="Tutup"><Ikon nama="silang" ukuran={16} /></button>}
    </div>
  );
}

export function Memuat({ teks = 'Memuat…' }) {
  return <p className="memuat"><span className="pemutar" aria-hidden="true" />{teks}</p>;
}

export function Toggle({ nyala, onUbah, label }) {
  return (
    <button type="button" className={`tog ${nyala ? 'nyala' : ''}`} aria-pressed={nyala} aria-label={label} onClick={onUbah}>
      <span />
    </button>
  );
}

export function Modal({ judul, onTutup, children, lebar }) {
  useEffect(() => {
    const tutup = (e) => { if (e.key === 'Escape') onTutup(); };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [onTutup]);
  return (
    <div className="modal-latar" onMouseDown={(e) => { if (e.target === e.currentTarget) onTutup(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={judul} style={lebar ? { maxWidth: lebar } : undefined}>
        <button type="button" className="cb modal-tutup" onClick={onTutup} aria-label="Tutup"><Ikon nama="silang" /></button>
        {children}
      </div>
    </div>
  );
}

// Pilih foto: unggah dari perangkat (dikecilkan dulu) atau tempel alamat gambar.
export function PilihFoto({ nilai, onUbah, kategori }) {
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');

  const unggah = async (e) => {
    const berkas = e.target.files?.[0];
    e.target.value = '';
    if (!berkas) return;
    setGalat(''); setSibuk(true);
    try {
      const dataUrl = await kecilkanFoto(berkas);
      const { url } = await api.unggahFoto(dataUrl);
      onUbah(url);
    } catch (err) {
      setGalat(err.message);
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div className="pilih-foto">
      <Foto src={nilai} className="pilih-foto-pratinjau" alt="Pratinjau foto" kategori={kategori} />
      <div className="pilih-foto-aksi">
        <label className="btn-o btn-kecil pilih-foto-unggah">
          <Ikon nama="foto" ukuran={16} /> {sibuk ? 'Mengunggah…' : 'Unggah foto'}
          <input type="file" accept="image/*" hidden onChange={unggah} disabled={sibuk} />
        </label>
        {nilai && <button type="button" className="tautan teks-merah" onClick={() => onUbah('')}>Hapus foto</button>}
        <input className="input-kecil" placeholder="atau tempel alamat gambar (https://…)"
          value={nilai?.startsWith('/uploads/') ? '' : nilai ?? ''} onChange={(e) => onUbah(e.target.value)} />
        {galat && <small className="teks-merah">{galat}</small>}
      </div>
    </div>
  );
}

// Kolom isian bergaya referensi: ikon di kiri, label di atas.
export function Kolom({ label, ikon, galat, children, ekstra }) {
  return (
    <label className="fld">
      {label}
      <span className={`box ${galat ? 'err' : ''}`}>
        {ikon && <Ikon nama={ikon} ukuran={18} className="mu" />}
        {children}
        {ekstra}
      </span>
      {galat && <small>{galat}</small>}
    </label>
  );
}

// Kartu tenant (beranda dan daftar tenant): foto, status buka, waktu tunggu, jumlah antrean.
export function KartuTenant({ t, onBuka }) {
  return (
    <button type="button" className={`tcard ${t.status_buka ? '' : 'tutup'}`} onClick={onBuka}>
      <span className="top">
        <Foto src={t.foto} alt={t.nama} />
        <span className={`chip ${t.status_buka ? 'c-ok' : 'c-bad'}`} style={{ left: 10, top: 10 }}>{t.status_buka ? 'Buka' : 'Tutup'}</span>
        {t.status_buka && (
          <span className="chip c-putih" style={{ right: 10, bottom: 10 }}><Ikon nama="jam" ukuran={13} />±{Math.max(t.estimasi_tunggu_menit ?? 0, 1)} mnt</span>
        )}
      </span>
      <span className="badan">
        <b>{t.nama}</b>
        <span className="row" style={{ gap: 4 }}>
          {t.jumlah_ulasan > 0
            ? <><Ikon nama="bintang" ukuran={13} className="bintang-isi" />{angkaRating(t.rating)} ·</>
            : <span className="c-baru">Baru</span>}
          {' '}{t.antrean_aktif} antrean · {t.lokasi ?? 'Kantin Pusat'}
        </span>
      </span>
    </button>
  );
}

// ── Bintang 1–5: tampilan (dibulatkan ke setengah) dan masukan ──
export function Bintang({ nilai = 0, ukuran = 16 }) {
  return (
    <span className="bintang-baris" role="img" aria-label={`${nilai} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((b) => (
        <Ikon key={b} nama="bintang" ukuran={ukuran} tebal={1.6} className={Math.round(nilai) >= b ? 'bintang-isi' : 'bintang-kosong'} />
      ))}
    </span>
  );
}

const ARTI_BINTANG = ['', 'Kecewa', 'Kurang', 'Cukup', 'Enak', 'Mantap banget!'];
export function PilihBintang({ nilai, onUbah }) {
  return (
    <div className="pilih-bintang">
      <div role="radiogroup" aria-label="Beri bintang">
        {[1, 2, 3, 4, 5].map((b) => (
          <button key={b} type="button" role="radio" aria-checked={nilai === b} aria-label={`${b} bintang`} onClick={() => onUbah(b)}>
            <Ikon nama="bintang" ukuran={34} tebal={1.6} className={nilai >= b ? 'bintang-isi' : 'bintang-kosong'} />
          </button>
        ))}
      </div>
      <span className="mu kecil" aria-live="polite">{nilai ? ARTI_BINTANG[nilai] : 'Ketuk bintang untuk menilai'}</span>
    </div>
  );
}
