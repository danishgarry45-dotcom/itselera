// RekapTenant.jsx
// Rekap harian tenant: jumlah pesanan, pendapatan (tanpa biaya layanan), menu terlaris, dan daftar pesanan hari ini.

import { useState } from 'react';
import { api, rupiah, jam, angkaRating } from '../../api.js';
import { Ikon, Pesan, Memuat, StatusChip, Bintang } from '../../components.jsx';
import { usePolling, kodeAntrean } from '../../util.js';

export default function RekapTenant({ user }) {
  const [rekap, setRekap] = useState(null);
  const [pesanan, setPesanan] = useState([]);
  const [galat, setGalat] = useState('');
  const [ulasan, setUlasan] = useState(null);

  usePolling(() => {
    api.rekapTenant().then(setRekap).catch((e) => setGalat(e.message));
    api.pesananTenant().then(setPesanan).catch(() => {});
    api.ulasanTenant(user.tenant_id).then(setUlasan).catch(() => {});
  }, 10000);

  if (!rekap) return galat ? <Pesan>{galat}</Pesan> : <Memuat />;
  const maks = Math.max(1, ...rekap.terlaris.map((t) => t.terjual));

  return (
    <>
      <div className="mh">
        <div style={{ flex: 1 }}>
          <h1>Rekap harian</h1>
          <p className="mu" style={{ fontSize: 13 }}>Pendapatan dihitung dari pesanan yang sudah dibayar, tanpa biaya layanan Rp500.</p>
        </div>
      </div>
      <div className="stats">
        <div className="stat utama"><span className="si"><Ikon nama="struk" /></span><span><span className="l">Pesanan hari ini</span><span className="v">{rekap.jumlah_pesanan}</span></span></div>
        <div className="stat"><span className="si" style={{ background: 'var(--okt)', color: 'var(--ok)' }}><Ikon nama="centang" /></span><span><span className="l">Selesai diambil</span><span className="v">{rekap.selesai}</span></span></div>
        <div className="stat"><span className="si" style={{ background: 'var(--lot)', color: '#8A6200' }}><Ikon nama="uang" /></span><span><span className="l">Pendapatan</span><span className="v">{rupiah(rekap.pendapatan)}</span></span></div>
        <div className="stat"><span className="si" style={{ background: 'var(--lot)' }}><Ikon nama="bintang" className="bintang-isi" /></span><span><span className="l">Rating (semua waktu)</span><span className="v">{rekap.jumlah_ulasan > 0 ? angkaRating(rekap.rating) : '–'}</span><span className="l" style={{ fontSize: 12 }}>{rekap.jumlah_ulasan} ulasan</span></span></div>
      </div>

      <div className="dua-kolom">
        <div className="panel sempit" style={{ padding: 18, position: 'static' }}>
          <h2 style={{ fontSize: 17, marginBottom: 12 }}>Menu terlaris</h2>
          {rekap.terlaris.length === 0 ? <p className="mu kecil">Belum ada penjualan hari ini.</p> : rekap.terlaris.map((t, i) => (
            <div key={t.nama} style={{ marginBottom: 12 }}>
              <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}><b>{i + 1}. {t.nama}</b><span className="mu">{t.terjual} porsi</span></div>
              <span className="progres in" style={{ marginTop: 6 }}><i style={{ width: `${(t.terjual / maks) * 100}%` }} /></span>
            </div>
          ))}
          <h2 style={{ fontSize: 17, margin: '18px 0 4px' }}>Ulasan terbaru</h2>
          {!ulasan || ulasan.jumlah === 0 ? <p className="mu kecil">Belum ada ulasan.</p> : ulasan.ulasan.slice(0, 5).map((r) => (
            <div key={r.id} className="ulasan-item">
              <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}><Bintang nilai={r.bintang} ukuran={13} /><span className="mu kecil">{r.pengulas}</span></div>
              {r.komentar && <p style={{ fontSize: 13 }}>{r.komentar}</p>}
            </div>
          ))}
        </div>
        <div className="panel lebar">
          <h2 style={{ fontSize: 17, padding: '16px 18px 4px' }}>Pesanan hari ini</h2>
          <div className="gulir">
            <table className="mt">
              <thead><tr><th>Nomor</th><th>Jam bayar</th><th>Pembeli</th><th>Isi</th><th>Pendapatan</th><th>Status</th></tr></thead>
              <tbody>
                {pesanan.slice().reverse().map((o) => (
                  <tr key={o.id}>
                    <th>{kodeAntrean(o.tenant_id, o.nomor_antrean)}</th>
                    <td>{jam(o.dibayar_pada) || '–'}</td>
                    <td>{o.pemesan_nama}</td>
                    <td className="redup">{o.items.map((i) => `${i.menu_nama} ×${i.jumlah}`).join(', ')}</td>
                    <td>{rupiah(o.total_harga)}</td>
                    <td><StatusChip status={o.status} /></td>
                  </tr>
                ))}
                {pesanan.length === 0 && <tr><td colSpan={6} className="mu" style={{ textAlign: 'center', padding: 24 }}>Belum ada pesanan.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
