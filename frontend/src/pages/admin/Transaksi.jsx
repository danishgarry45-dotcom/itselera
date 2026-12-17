// Transaksi.jsx
// Riwayat transaksi seluruh tenant (200 terakhir) dengan saringan status dan pencarian.

import { useState } from 'react';
import { api, rupiah, keTanggal } from '../../api.js';
import { Pesan, Memuat, StatusChip, Chip, Ikon } from '../../components.jsx';
import { usePolling, LABEL_STATUS, kodeAntrean } from '../../util.js';

const BAYAR = { LUNAS: ['Lunas', 'ok'], PENDING: ['Menunggu', 'lo'], GAGAL: ['Gagal', 'bad'], REFUND: ['Refund', 'in'] };
const waktu = (s) => keTanggal(s)?.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) ?? '';

export default function Transaksi() {
  const [transaksi, setTransaksi] = useState(null);
  const [saring, setSaring] = useState('');
  const [cari, setCari] = useState('');
  const [galat, setGalat] = useState('');

  usePolling(() => {
    api.transaksiAdmin().then((t) => { setTransaksi(t); setGalat(''); }).catch((e) => setGalat(e.message));
  }, 10000);

  if (!transaksi) return galat ? <Pesan>{galat}</Pesan> : <Memuat />;
  const kunci = cari.trim().toLowerCase();
  const tampil = transaksi.filter((o) => (!saring || o.status === saring)
    && (!kunci || `${kodeAntrean(o.tenant_id, o.nomor_antrean)} ${o.tenant_nama} ${o.pemesan_nama} ${o.pemesan_nrp}`.toLowerCase().includes(kunci)));

  return (
    <>
      <div className="mh">
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1>Transaksi</h1>
          <p className="mu" style={{ fontSize: 13 }}>{transaksi.length} transaksi terakhir dari semua tenant</p>
        </div>
        <label className="srch">
          <Ikon nama="cari" className="mu" />
          <input aria-label="Cari transaksi" placeholder="Nomor, tenant, nama, NRP…" value={cari} onChange={(e) => setCari(e.target.value)} />
        </label>
      </div>
      <Pesan>{galat}</Pesan>

      <div className="panel">
        <div className="filter-baris">
          <button type="button" className={`chip-pilih ${!saring ? 'on' : ''}`} onClick={() => setSaring('')}>Semua</button>
          {Object.entries(LABEL_STATUS).map(([k, v]) => (
            <button key={k} type="button" className={`chip-pilih ${saring === k ? 'on' : ''}`} onClick={() => setSaring(k)}>{v}</button>
          ))}
        </div>
        <div className="gulir">
          <table className="mt">
            <thead><tr><th>Nomor</th><th>Waktu</th><th>Tenant</th><th>Pemesan</th><th>Bagian tenant</th><th>Bayar</th><th>Status</th></tr></thead>
            <tbody>
              {tampil.map((o) => {
                const [labelBayar, jenisBayar] = BAYAR[o.status_bayar] ?? [o.status_bayar ?? '–', 'gr'];
                return (
                  <tr key={o.id}>
                    <th>{kodeAntrean(o.tenant_id, o.nomor_antrean)}<span className="mu kecil" style={{ display: 'block', fontWeight: 500 }}>#{o.id}</span></th>
                    <td className="redup">{waktu(o.dibuat_pada)}</td>
                    <td>{o.tenant_nama}</td>
                    <td>{o.pemesan_nama}<span className="mu kecil" style={{ display: 'block' }}>NRP {o.pemesan_nrp ?? '–'}</span></td>
                    <td style={{ fontWeight: 700 }}>{rupiah(o.total_harga)}<span className="mu kecil" style={{ display: 'block', fontWeight: 500 }}>checkout #{o.checkout_id}</span></td>
                    <td><Chip jenis={jenisBayar}>{labelBayar}</Chip></td>
                    <td><StatusChip status={o.status} /></td>
                  </tr>
                );
              })}
              {tampil.length === 0 && <tr><td colSpan={7} className="mu" style={{ textAlign: 'center', padding: 28 }}>Tidak ada transaksi yang cocok.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
