// DasborAdmin.jsx
// Dasbor pengelola Kantin Pusat ITS: ringkasan hari ini dan status semua tenant.

import { useState } from 'react';
import { api, rupiah, angkaRating } from '../../api.js';
import { Pesan, Memuat, Foto, Ikon, ChipBuka } from '../../components.jsx';
import { usePolling, ribuan } from '../../util.js';

export default function DasborAdmin({ pergi }) {
  const [ringkasan, setRingkasan] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [galat, setGalat] = useState('');

  usePolling(() => {
    Promise.all([api.ringkasanAdmin(), api.daftarTenant()])
      .then(([r, t]) => { setRingkasan(r); setTenants(t); setGalat(''); })
      .catch((e) => setGalat(e.message));
  }, 10000);

  if (!ringkasan) return galat ? <Pesan>{galat}</Pesan> : <Memuat />;
  const h = ringkasan.hari_ini;
  const buka = tenants.filter((t) => t.status_buka).length;

  return (
    <>
      <div className="mh">
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1>Dasbor kampus</h1>
          <p className="mu" style={{ fontSize: 13 }}>Ringkasan hari ini di Kantin Pusat ITS · diperbarui tiap 10 detik</p>
        </div>
        <button type="button" className="btn-o" onClick={() => pergi('admin-transaksi')}><Ikon nama="transaksi" ukuran={18} />Lihat transaksi</button>
      </div>
      <Pesan>{galat}</Pesan>

      <div className="stats">
        <div className="stat utama"><span className="si"><Ikon nama="struk" /></span><span><span className="l">Total pesanan</span><span className="v">{h.total_pesanan}</span><span className="l" style={{ fontSize: 12 }}>{h.transaksi_lunas} lunas</span></span></div>
        <div className="stat"><span className="si" style={{ background: 'var(--okt)', color: 'var(--ok)' }}><Ikon nama="uang" /></span><span><span className="l">Omzet tenant</span><span className="v">{ribuan(h.omzet)}</span><span className="l" style={{ fontSize: 12 }}>{rupiah(h.omzet)}</span></span></div>
        <div className="stat"><span className="si" style={{ background: 'var(--lot)', color: '#8A6200' }}><Ikon nama="kartu" /></span><span><span className="l">Biaya layanan</span><span className="v">{rupiah(h.pendapatan_layanan)}</span><span className="l" style={{ fontSize: 12 }}>Rp500 per checkout · {h.checkout_lunas} checkout</span></span></div>
        <div className="stat"><span className="si" style={{ background: 'var(--skyt)', color: '#1C6E96' }}><Ikon nama="toko" /></span><span><span className="l">Tenant buka</span><span className="v">{buka} / {tenants.length}</span><span className="l" style={{ fontSize: 12 }}>{h.batal_atau_ditolak} batal · {h.refund} refund</span></span></div>
      </div>

      <div className="panel">
        <h2 style={{ fontSize: 17, padding: '16px 18px 4px' }}>Status tenant</h2>
        <div className="gulir">
          <table className="mt">
            <thead><tr><th>Tenant</th><th>Status</th><th>Rating</th><th>Antrean aktif</th><th>Waktu tunggu</th><th>Omzet hari ini</th></tr></thead>
            <tbody>
              {tenants.map((t) => {
                const r = ringkasan.per_tenant.find((x) => x.id === t.id);
                return (
                  <tr key={t.id}>
                    <th><span className="sel-menu"><Foto src={t.foto} alt="" /><span>{t.nama}<span className="mu kecil" style={{ display: 'block', fontWeight: 500 }}>{t.lokasi ?? '–'}</span></span></span></th>
                    <td><ChipBuka buka={t.status_buka} /></td>
                    <td>{t.jumlah_ulasan > 0 ? <span className="row" style={{ gap: 4 }}><Ikon nama="bintang" ukuran={14} className="bintang-isi" /><b>{angkaRating(t.rating)}</b><span className="mu kecil">({t.jumlah_ulasan})</span></span> : <span className="mu">Belum ada</span>}</td>
                    <td>{t.antrean_aktif}</td>
                    <td>{t.status_buka ? `±${Math.max(t.estimasi_tunggu_menit, 1)} mnt` : '–'}</td>
                    <td style={{ fontWeight: 700 }}>{rupiah(r?.omzet_hari_ini ?? 0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
