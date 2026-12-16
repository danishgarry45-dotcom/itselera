// PesananSaya.jsx
// Daftar pesanan mahasiswa: yang masih berjalan di atas (tiket nomor antrean), riwayat di bawah.

import { useState } from 'react';
import { api, rupiah, keTanggal } from '../../api.js';
import { Ikon, Gear, StatusChip, Foto, Pesan, Memuat } from '../../components.jsx';
import { usePolling, kodeAntrean, PROGRES_STATUS } from '../../util.js';

const AKTIF = ['MENUNGGU_BAYAR', 'DIBAYAR', 'DITERIMA', 'DIPROSES', 'SIAP'];

const tanggal = (s) => keTanggal(s)?.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) ?? '';

export default function PesananSaya({ user, pergi }) {
  const [daftar, setDaftar] = useState(null);
  const [galat, setGalat] = useState('');
  usePolling(() => api.pesananSaya().then(setDaftar).catch((e) => setGalat(e.message)), 5000);

  // Tiket yang belum dibayar ditampilkan sekali per checkout (bayarnya sekaligus).
  const belumBayar = new Map();
  for (const o of daftar ?? []) {
    if (o.status !== 'MENUNGGU_BAYAR') continue;
    if (!belumBayar.has(o.checkout_id)) belumBayar.set(o.checkout_id, []);
    belumBayar.get(o.checkout_id).push(o);
  }
  const aktif = (daftar ?? []).filter((o) => AKTIF.includes(o.status) && o.status !== 'MENUNGGU_BAYAR');
  const riwayat = (daftar ?? []).filter((o) => !AKTIF.includes(o.status));
  const ringkasItem = (o) => o.items.map((i) => `${i.menu_nama} ×${i.jumlah}`).join(', ');

  return (
    <div className="hal">
      <header className="hd">
        <Gear ukuran={200} style={{ right: -60, top: -70 }} />
        <div className="bar-atas">
          <h1 className="judul" style={{ fontSize: 24 }}>Pesanan saya</h1>
          <span className="avatar" aria-hidden="true">{user.nama.split(' ').slice(0, 2).map((k) => k[0]).join('').toUpperCase()}</span>
        </div>
        <p style={{ color: '#DCDAF5', fontSize: 13, marginTop: 6 }}>{user.nama} · NRP {user.nrp ?? '–'}</p>
      </header>

      <div className="isi-hal" style={{ marginTop: 18 }}>
        <Pesan>{galat}</Pesan>
        {daftar === null ? <Memuat /> : daftar.length === 0 ? (
          <div className="card kosong">
            <span className="bulat"><Ikon nama="struk" ukuran={30} /></span>
            <b style={{ color: 'var(--ink)' }}>Belum ada pesanan</b>
            <span>Pesan dari kelas, ambil tanpa antre.</span>
            <button type="button" className="btn-y" onClick={() => pergi('tenants')}>Mulai pesan</button>
          </div>
        ) : (
          <>
            {(aktif.length > 0 || belumBayar.size > 0) && <h2 style={{ fontSize: 18 }}>Sedang berjalan</h2>}
            <div className="lis-tenant">
              {[...belumBayar.entries()].map(([cid, tiket]) => (
                <button key={`c${cid}`} type="button" className="tiket-aktif" style={{ margin: 0, width: '100%', background: 'var(--lot)' }} onClick={() => pergi('bayar', { checkoutId: cid })}>
                  <span className="notch" style={{ left: -11 }} /><span className="notch" style={{ right: -11 }} />
                  <span className="tiket-kiri"><small>BAYAR</small><b style={{ fontSize: 22 }}>QRIS</b></span>
                  <span className="tiket-kanan">
                    <span className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
                      <span className="nm">Checkout #{cid} · {tiket.length} tenant</span><Ikon nama="kanan" ukuran={18} />
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{tiket.map((o) => o.tenant_nama).join(' + ')}</span>
                    <span style={{ fontSize: 12, fontWeight: 700 }}>Menunggu pembayaran {rupiah(tiket[0].total_bayar)} · ketuk untuk bayar</span>
                  </span>
                </button>
              ))}
              {aktif.map((o) => (
                <button key={o.id} type="button" className="tiket-aktif" style={{ margin: 0, width: '100%' }} onClick={() => pergi('status', { orderId: o.id })}>
                  <span className="notch" style={{ left: -11 }} /><span className="notch" style={{ right: -11 }} />
                  <span className="tiket-kiri">
                    <small>ANTREAN</small>
                    <b>{kodeAntrean(o.tenant_id, o.nomor_antrean)}</b>
                  </span>
                  <span className="tiket-kanan">
                    <span className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
                      <span className="nm">{o.tenant_nama}</span><Ikon nama="kanan" ukuran={18} />
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{o.pesan_status}</span>
                    {o.pesan_belum_dibaca > 0 && <span className="chip" style={{ background: 'var(--bad)', color: '#fff', alignSelf: 'flex-start' }}><Ikon nama="chat" ukuran={12} />{o.pesan_belum_dibaca} pesan baru dari tenant</span>}
                    <span className="progres"><i style={{ width: `${PROGRES_STATUS[o.status]}%` }} /></span>
                  </span>
                </button>
              ))}
            </div>

            {riwayat.length > 0 && <h2 style={{ fontSize: 18, marginTop: 8 }}>Riwayat</h2>}
            <div className="lis-tenant">
              {riwayat.map((o) => (
                <button key={o.id} type="button" className="mi" style={{ border: 0, textAlign: 'left', width: '100%' }} onClick={() => pergi('status', { orderId: o.id })}>
                  <Foto src={o.items[0]?.foto} alt="" className="im" />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                      <span className="nm">{kodeAntrean(o.tenant_id, o.nomor_antrean)} · {o.tenant_nama}</span>
                    </span>
                    <span className="ds" style={{ display: 'block' }}>{ringkasItem(o)}</span>
                    <span className="bt">
                      <span className="price">{rupiah(o.total_harga)} <span className="mu kecil" style={{ fontWeight: 500 }}>· {tanggal(o.dibuat_pada)}</span></span>
                      <span className="row" style={{ gap: 6 }}>
                        {o.status === 'SELESAI' && !o.ulasan && <span className="chip c-lo"><Ikon nama="bintang" ukuran={12} />Beri ulasan</span>}
                        <StatusChip status={o.status} />
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
