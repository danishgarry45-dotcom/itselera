// DaftarTenant.jsx
// Semua tenant Kantin Pusat ITS, plus pencarian menu lintas tenant (dari kotak cari dan kategori di beranda).

import { useState } from 'react';
import { api, rupiah } from '../../api.js';
import { Ikon, Gear, KartuTenant, Foto, Chip, Pesan } from '../../components.jsx';
import { usePolling, KATEGORI } from '../../util.js';

export default function DaftarTenant({ pergi, awal = {} }) {
  const [tenants, setTenants] = useState(null);
  const [menus, setMenus] = useState([]);
  const [galat, setGalat] = useState('');
  const [cari, setCari] = useState(awal.cari ?? '');
  const [kategori, setKategori] = useState(awal.kategori ?? '');
  const [urut, setUrut] = useState(awal.urut ?? '');

  usePolling(() => {
    api.daftarTenant().then(setTenants).catch((e) => setGalat(e.message));
    api.semuaMenu().then(setMenus).catch(() => {});
  }, 10000);

  const kunci = cari.trim().toLowerCase();
  const modeMenu = Boolean(kunci || kategori);
  const bukaById = Object.fromEntries((tenants ?? []).map((t) => [t.id, t.status_buka]));
  const hasilMenu = menus.filter((m) => m.tersedia
    && (!kategori || m.kategori === kategori)
    && (!kunci || `${m.nama} ${m.deskripsi ?? ''} ${m.tenant_nama}`.toLowerCase().includes(kunci)));

  let daftar = [...(tenants ?? [])];
  if (urut === 'buka') daftar = daftar.filter((t) => t.status_buka);
  if (urut === 'cepat') daftar.sort((a, b) => (b.status_buka - a.status_buka) || (a.estimasi_tunggu_menit - b.estimasi_tunggu_menit));

  const chip = (aktif, label, onClick) => (
    <button key={label} type="button" className={`chip-pilih ${aktif ? 'on' : ''}`} onClick={onClick}>{label}</button>
  );

  return (
    <div className="hal">
      <header className="hd">
        <Gear ukuran={200} style={{ right: -60, top: -70 }} />
        <div className="bar-atas">
          <button type="button" className="cb gl" onClick={() => pergi('beranda')} aria-label="Kembali ke beranda"><Ikon nama="kembali" /></button>
          <h1 className="judul">Tenant Kantin Pusat</h1>
        </div>
        <form className="kotak-cari-besar" role="search" onSubmit={(e) => e.preventDefault()}>
          <Ikon nama="cari" className="mu" />
          <input aria-label="Cari menu atau tenant" placeholder="Cari menu atau tenant…" value={cari} onChange={(e) => setCari(e.target.value)} />
          {cari && <button type="button" className="tombol-scan" style={{ background: 'var(--bg)' }} onClick={() => setCari('')} aria-label="Hapus pencarian"><Ikon nama="silang" /></button>}
        </form>
      </header>

      <div className="isi-hal" style={{ marginTop: 16 }}>
        <div className="chips">
          {chip(!kategori && !urut, 'Semua', () => { setKategori(''); setUrut(''); })}
          {chip(urut === 'buka', 'Sedang buka', () => { setKategori(''); setUrut(urut === 'buka' ? '' : 'buka'); })}
          {chip(urut === 'cepat', 'Antrean tersingkat', () => { setKategori(''); setUrut(urut === 'cepat' ? '' : 'cepat'); })}
          {KATEGORI.map((k) => chip(kategori === k, k, () => { setUrut(''); setKategori(kategori === k ? '' : k); }))}
        </div>
        <Pesan>{galat}</Pesan>

        {tenants === null ? <p className="mu">Memuat…</p> : modeMenu ? (
          <>
            <p className="mu kecil">{hasilMenu.length} menu {kategori && `· ${kategori}`} {kunci && `untuk “${cari.trim()}”`}</p>
            <div className="lis-menu">
              {hasilMenu.map((m) => (
                <button key={m.id} type="button" className="mi" style={{ border: 0, textAlign: 'left', width: '100%' }} onClick={() => pergi('menu', { tenantId: m.tenant_id })}>
                  <Foto src={m.foto} alt={m.nama} kategori={m.kategori} className="im" />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="nm" style={{ display: 'block' }}>{m.nama}</span>
                    <span className="ds" style={{ display: 'block' }}>{m.tenant_nama}</span>
                    <span className="bt">
                      <span className="price">{rupiah(m.harga)}</span>
                      {bukaById[m.tenant_id] ? <Chip jenis="gr">{m.waktu_persiapan_menit} mnt</Chip> : <Chip jenis="bad">Tenant tutup</Chip>}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            {hasilMenu.length === 0 && (
              <div className="kosong"><span className="bulat"><Ikon nama="cari" ukuran={30} /></span><b>Menu tidak ditemukan</b><span>Coba kata lain, misalnya “geprek” atau “es”.</span></div>
            )}
          </>
        ) : (
          <div className="lis-tenant">
            {daftar.map((t) => <KartuTenant key={t.id} t={t} onBuka={() => pergi('menu', { tenantId: t.id })} />)}
          </div>
        )}
      </div>
    </div>
  );
}
