// Masuk.jsx
// Halaman Masuk dan Daftar (dua tab, seperti page_login di acuan Flexi GameSeat), tampilan layar 05 referensi.
// Pendaftaran publik selalu membuat akun MAHASISWA; akun tenant dan admin berasal dari data awal.

import { useState } from 'react';
import { api } from '../api.js';
import { Pesan, Logo, ChipKampus, Gear, Ikon, Kolom } from '../components.jsx';

const AKUN_DEMO = [
  ['Mahasiswa', 'budi@student.its.ac.id', 'mhs123'],
  ['Tenant Dapur Nusantara', 'tenant1@itselera.id', 'tenant123'],
  ['Admin kampus', 'admin@itselera.id', 'admin123'],
];

export default function Masuk({ dariCheckout, onBerhasil, pergi }) {
  const [tab, setTab] = useState('masuk');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [lihat, setLihat] = useState(false);
  const [login, setLogin] = useState({ email: '', password: '' });
  const [daftar, setDaftar] = useState({ nama: '', nrp: '', email: '', password: '', konfirmasi: '' });

  // Validasi sengaja dilakukan backend, supaya penolakan terlihat di tab Network saat demo.
  const kirim = async (e, aksi) => {
    e.preventDefault();
    setGalat('');
    setSibuk(true);
    try {
      onBerhasil(await aksi());
    } catch (err) {
      setGalat(err.message);
    } finally {
      setSibuk(false);
    }
  };

  const gantiTab = (t) => { setTab(t); setGalat(''); };
  const ubahLogin = (k) => (e) => setLogin({ ...login, [k]: e.target.value });
  const ubahDaftar = (k) => (e) => setDaftar({ ...daftar, [k]: e.target.value });
  const tombolMata = (
    <button type="button" onClick={() => setLihat(!lihat)} aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
      style={{ border: 0, background: 'none', padding: 4, color: 'var(--mu)', display: 'flex' }}>
      <Ikon nama="mata" ukuran={18} />
    </button>
  );

  return (
    <section className="masuk">
      <div className="masuk-kartu">
        <div className="masuk-brand">
          <Gear ukuran={280} style={{ right: -110, top: -70 }} />
          <ChipKampus />
          <Logo ukuran={58} gelap />
          <h1>Selera kampus,<br />tanpa antre.</h1>
          <p>Lihat menu tanpa akun. Untuk pesan dan lacak antrean, masuk dulu.</p>
        </div>

        <div className="masuk-sheet">
          <div className="tab-dua" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'masuk'} className={tab === 'masuk' ? 'on' : ''} onClick={() => gantiTab('masuk')}>Masuk</button>
            <button type="button" role="tab" aria-selected={tab === 'daftar'} className={tab === 'daftar' ? 'on' : ''} onClick={() => gantiTab('daftar')}>Daftar</button>
          </div>

          {dariCheckout && (
            <Pesan tipe="kuning">Keranjangmu aman. Setelah masuk, langsung lanjut checkout.</Pesan>
          )}
          <Pesan onTutup={() => setGalat('')}>{galat}</Pesan>

          {tab === 'masuk' ? (
            <form onSubmit={(e) => kirim(e, () => api.login(login.email, login.password))} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <Kolom label="Email kampus atau NRP" ikon="surat">
                <input autoComplete="username" placeholder="nama@student.its.ac.id" value={login.email} onChange={ubahLogin('email')} />
              </Kolom>
              <Kolom label="Kata sandi" ikon="gembok" ekstra={tombolMata}>
                <input type={lihat ? 'text' : 'password'} autoComplete="current-password" placeholder="Kata sandi" value={login.password} onChange={ubahLogin('password')} />
              </Kolom>
              <button type="submit" className="btn-y btn-besar penuh" disabled={sibuk}>{sibuk ? 'Memproses…' : 'Masuk'}<Ikon nama="panah" ukuran={18} /></button>
            </form>
          ) : (
            <form onSubmit={(e) => kirim(e, () => api.daftar(daftar))} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <Kolom label="Nama lengkap" ikon="akun"><input autoComplete="name" value={daftar.nama} onChange={ubahDaftar('nama')} /></Kolom>
              <Kolom label="NRP" ikon="kartu"><input inputMode="numeric" placeholder="10 digit" value={daftar.nrp} onChange={ubahDaftar('nrp')} /></Kolom>
              <Kolom label="Email kampus" ikon="surat"><input type="email" autoComplete="email" placeholder="nama@student.its.ac.id" value={daftar.email} onChange={ubahDaftar('email')} /></Kolom>
              <div className="baris-2">
                <Kolom label="Kata sandi" ikon="gembok"><input type="password" autoComplete="new-password" value={daftar.password} onChange={ubahDaftar('password')} /></Kolom>
                <Kolom label="Ulangi" ikon="gembok"><input type="password" autoComplete="new-password" value={daftar.konfirmasi} onChange={ubahDaftar('konfirmasi')} /></Kolom>
              </div>
              <button type="submit" className="btn-y btn-besar penuh" disabled={sibuk}>{sibuk ? 'Memproses…' : 'Daftar dan masuk'}</button>
            </form>
          )}

          <button type="button" className="tautan" style={{ alignSelf: 'center' }} onClick={() => pergi(dariCheckout ? 'keranjang' : 'beranda')}>
            {dariCheckout ? 'Kembali ke keranjang' : 'Lihat menu dulu tanpa masuk'}
          </button>

          <details className="akun-demo">
            <summary>Akun demo</summary>
            <ul>
              {AKUN_DEMO.map(([peran, email, sandi]) => (
                <li key={email}>
                  <button type="button" onClick={() => { setTab('masuk'); setLogin({ email, password: sandi }); }}>
                    <b>{peran}</b><span>{email} · {sandi}</span>
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </section>
  );
}
