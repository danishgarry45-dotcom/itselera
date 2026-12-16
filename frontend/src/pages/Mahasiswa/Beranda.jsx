// Beranda.jsx
// Layar 01 referensi ITSelera: header indigo, pencarian, tiket pesanan aktif, kategori,
// info "pesan sebelum kelas selesai", dan tenant dengan antrean tersingkat.

import { useState } from 'react';
import { api } from '../../api.js';
import { Ikon, Logo, ChipKampus, Gear, KartuTenant } from '../../components.jsx';
import AnimasiStatus from '../../AnimasiStatus.jsx';
import { usePolling, kodeAntrean, LABEL_STATUS, PROGRES_STATUS } from '../../util.js';

const AKTIF = ['MENUNGGU_BAYAR', 'DIBAYAR', 'DITERIMA', 'DIPROSES', 'SIAP'];
const KATEGORI_CEPAT = [
  ['Makanan', 'mangkuk', { kategori: 'Makanan' }],
  ['Minuman', 'gelas', { kategori: 'Minuman' }],
  ['Camilan', 'kue', { kategori: 'Camilan' }],
  ['Tercepat', 'kilat', { urut: 'cepat' }],
  ['Semua', 'grid', {}],
];
const inisial = (nama = '') => nama.split(' ').filter(Boolean).slice(0, 2).map((k) => k[0]).join('').toUpperCase();

export default function Beranda({ user, pergi }) {
  const [tenants, setTenants] = useState(null);
  const [aktif, setAktif] = useState(null);
  const [cari, setCari] = useState('');

  usePolling(() => {
    api.daftarTenant().then(setTenants).catch(() => setTenants([]));
    if (user) api.pesananSaya().then((d) => {
      const semua = d.filter((o) => AKTIF.includes(o.status));
      setAktif(semua[0] ? { ...semua[0], lainnya: semua.length - 1 } : null);
    }).catch(() => {});
  }, 5000, [user?.id]);

  const buka = (tenants ?? []).filter((t) => t.status_buka);
  const tersingkat = [...(tenants ?? [])].sort((a, b) =>
    (b.status_buka - a.status_buka) || ((a.estimasi_tunggu_menit ?? 0) - (b.estimasi_tunggu_menit ?? 0)));

  const kirimCari = (e) => { e.preventDefault(); pergi('tenants', { cari: cari.trim() }); };
  const subTiket = aktif && ({
    MENUNGGU_BAYAR: 'Menunggu pembayaran',
    DIPROSES: `Sedang dibuat · ±${aktif.estimasi_menit ?? '–'} mnt`,
    SIAP: 'Siap diambil sekarang!',
  }[aktif.status] ?? LABEL_STATUS[aktif.status]);

  return (
    <div className="hal">
      <header className="hd beranda-hd">
        <Gear ukuran={230} style={{ right: -70, top: -60 }} />
        <div className="hero-ilustrasi hanya-desktop"><AnimasiStatus status="DIPROSES" polos /></div>
        <div className="bar-atas">
          <span className="hanya-hp" style={{ flex: 1 }}><Logo ukuran={38} gelap /></span>
          <span className="hanya-desktop" style={{ flex: 1 }}><ChipKampus><span style={{ opacity: .8, fontWeight: 500 }}>· {buka.length} tenant buka</span></ChipKampus></span>
          <button type="button" className="cb gl" aria-label="Pesanan saya" onClick={() => pergi(user ? 'pesanan-saya' : 'masuk')}>
            <Ikon nama="lonceng" />{aktif && <span className="titik" style={{ minWidth: 10, height: 10, top: 8, right: 9, padding: 0 }} />}
          </button>
          <button type="button" className="avatar hanya-hp" onClick={() => pergi(user ? 'pesanan-saya' : 'masuk')} aria-label={user ? user.nama : 'Masuk'}>
            {user ? inisial(user.nama) : <Ikon nama="akun" ukuran={20} />}
          </button>
        </div>
        <div className="row hanya-hp" style={{ gap: 10, marginTop: 14 }}>
          <ChipKampus />
          <span style={{ fontSize: 12, color: '#DCDAF5' }}>{buka.length} tenant buka</span>
        </div>
        <h1>{user ? `Hai ${user.nama.split(' ')[0]}, pesan dari kelas, ambil tanpa antre.` : 'Pesan dari kelas, ambil tanpa antre.'}</h1>
        <form className="kotak-cari-besar" onSubmit={kirimCari} role="search">
          <Ikon nama="cari" className="mu" />
          <input aria-label="Cari menu" placeholder="Cari geprek, es teh, bakso…" value={cari} onChange={(e) => setCari(e.target.value)} />
          <button type="submit" className="tombol-scan" aria-label="Cari"><Ikon nama="scan" /></button>
        </form>
      </header>

      {aktif ? (
        <button type="button" className="tiket-aktif" onClick={() => (aktif.status === 'MENUNGGU_BAYAR' ? pergi('bayar', { checkoutId: aktif.checkout_id }) : pergi('status', { orderId: aktif.id }))}>
          <span className="notch" style={{ left: -11 }} /><span className="notch" style={{ right: -11 }} />
          <span className="tiket-kiri">
            <small>ANTREAN</small>
            <b>{aktif.status === 'MENUNGGU_BAYAR' ? '—' : kodeAntrean(aktif.tenant_id, aktif.nomor_antrean)}</b>
          </span>
          <span className="tiket-kanan">
            <span className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
              <span className="nm">{aktif.tenant_nama}{aktif.lainnya > 0 ? ` +${aktif.lainnya} tiket` : ''}</span><Ikon nama="kanan" ukuran={18} />
            </span>
            <span className="row" style={{ gap: 6, fontSize: 12, fontWeight: 600 }}><Ikon nama="api" ukuran={14} />{subTiket}</span>
            <span className="progres"><i style={{ width: `${PROGRES_STATUS[aktif.status] ?? 0}%` }} /></span>
          </span>
        </button>
      ) : (
        <div className="card sambut-tamu" style={{ position: 'relative' }}>
          <span className="ikon-putih" style={{ background: 'var(--lot)', color: 'var(--ink)' }}><Ikon nama="struk" /></span>
          <span style={{ flex: 1, fontSize: 13 }}>
            <b style={{ display: 'block', fontSize: 14 }}>{user ? 'Belum ada pesanan aktif' : 'Lihat menu tanpa masuk'}</b>
            <span className="mu">{user ? 'Nomor antreanmu akan tampil di sini.' : 'Login hanya diminta saat checkout.'}</span>
          </span>
          <button type="button" className="btn-y btn-kecil" onClick={() => pergi('tenants')}>Pesan</button>
        </div>
      )}

      <div className="isi-hal" style={{ marginTop: 20 }}>
        <div className="beranda-grid">
          <nav className="kategori" aria-label="Kategori">
            {KATEGORI_CEPAT.map(([label, ikon, data]) => (
              <button key={label} type="button" className="cat" onClick={() => pergi('tenants', data)}>
                <span style={label === 'Minuman' ? { background: 'var(--skyt)' } : label === 'Tercepat' ? { background: 'var(--lot)', color: 'var(--ink)' } : undefined}>
                  <Ikon nama={ikon} ukuran={24} />
                </span>
                {label}
              </button>
            ))}
          </nav>
          <div className="info-langit">
            <span className="ikon-putih"><Ikon nama="kilat" /></span>
            Pesan sebelum kelas selesai, begitu sampai kantin pesananmu sudah siap. Bayar pakai QRIS, ada biaya layanan Rp500.
          </div>
        </div>

        <div className="judul-sek" style={{ marginTop: 6 }}>
          <h2>Antrean tersingkat</h2>
          <button type="button" className="tautan" onClick={() => pergi('tenants')}>Lihat semua</button>
        </div>
        {tenants === null ? (
          <p className="mu">Memuat tenant…</p>
        ) : (
          <div className="geser">
            {tersingkat.map((t) => <KartuTenant key={t.id} t={t} onBuka={() => pergi('menu', { tenantId: t.id })} />)}
          </div>
        )}
      </div>
    </div>
  );
}
