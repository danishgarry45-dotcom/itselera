// StatusPesanan.jsx
// Layar 03 referensi (Bayar QRIS simulasi, hitung mundur 5 menit) dan layar 04 (status pesanan):
// tiket nomor antrean, animasi koki (AnimasiStatus.jsx), stepper, detail, dan kartu tempat ambil.
// Diperbarui otomatis dengan polling tiap 5 detik.

import { useRef, useState } from 'react';
import { api, rupiah, jam } from '../../api.js';
import { Pesan, Memuat, Ikon, Gear, StatusChip, Foto, Bintang, PilihBintang } from '../../components.jsx';
import Bayar from './Bayar.jsx';
import ChatPesanan from '../../ChatPesanan.jsx';
import { usePolling, kodeAntrean, PROGRES_STATUS } from '../../util.js';
import AnimasiStatus from '../../AnimasiStatus.jsx';

const BOLEH_BATAL = ['MENUNGGU_BAYAR', 'DIBAYAR', 'DITERIMA'];
const BOLEH_CHAT = ['DIBAYAR', 'DITERIMA', 'DIPROSES', 'SIAP'];
const LANGKAH = [
  ['DIBAYAR', 'Dibayar', 'centang'],
  ['DITERIMA', 'Diterima', 'struk'],
  ['DIPROSES', 'Dibuat', 'api'],
  ['SIAP', 'Siap', 'tas'],
];

function RincianItem({ o }) {
  return (
    <div className="rincian">
      {o.items.map((i) => (
        <div key={i.id} className="r">
          <span>{i.menu_nama} ×{i.jumlah}{i.catatan && <span className="mu"> · {i.catatan}</span>}</span>
          <b>{rupiah(i.harga_satuan * i.jumlah)}</b>
        </div>
      ))}
      {o.jumlah_tiket > 1
        ? <div className="r"><span className="mu">Biaya layanan {rupiah(o.biaya_layanan)} dibayar sekali di checkout #{o.checkout_id} ({o.jumlah_tiket} tiket)</span></div>
        : <div className="r"><span className="mu">Biaya layanan</span><b>{rupiah(o.biaya_layanan)}</b></div>}
    </div>
  );
}

export default function StatusPesanan({ user, pergi, orderId }) {
  const [o, setO] = useState(null);
  const [galat, setGalat] = useState('');
  const [info, setInfo] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [saudara, setSaudara] = useState([]); // tiket lain dalam checkout yang sama
  const statusTerakhir = useRef(null);
  const [chatBuka, setChatBuka] = useState(false);
  const [bintang, setBintang] = useState(0);
  const [komentar, setKomentar] = useState('');

  const muat = () => api.pesanan(orderId).then((d) => {
    // Pesan sukses lama dihapus begitu status berubah (misalnya tenant sudah menerima).
    if (statusTerakhir.current && statusTerakhir.current !== d.status) setInfo('');
    statusTerakhir.current = d.status;
    setO(d);
    if (d.jumlah_tiket > 1) api.checkoutDetail(d.checkout_id).then((c) => setSaudara(c.pesanan.filter((x) => x.id !== d.id))).catch(() => {});
  }).catch((e) => setGalat(e.message));
  usePolling(muat, 5000, [orderId]);

  const jalankan = async (aksi, pesanBerhasil) => {
    setGalat(''); setInfo(''); setSibuk(true);
    try {
      const d = await aksi();
      statusTerakhir.current = d.status;
      setO(d);
      if (pesanBerhasil) setInfo(pesanBerhasil);
    } catch (e) {
      setGalat(e.message);
      muat();
    } finally {
      setSibuk(false);
    }
  };

  if (!o) return galat ? <div className="hal isi-hal" style={{ paddingTop: 20 }}><Pesan>{galat}</Pesan></div> : <Memuat />;

  const kode = kodeAntrean(o.tenant_id, o.nomor_antrean);
  const batal = () => jalankan(() => api.ubahStatus(o.id, 'DIBATALKAN'), 'Pesanan dibatalkan.');

  // ── Belum dibayar: halaman bayar untuk seluruh checkout ──
  if (o.status === 'MENUNGGU_BAYAR') return <Bayar pergi={pergi} checkoutId={o.checkout_id} />;

  // ── Layar 04: status pesanan ──
  const gagal = o.status === 'DIBATALKAN' || o.status === 'DITOLAK';
  const posisi = o.status === 'SELESAI' ? LANGKAH.length : LANGKAH.findIndex(([s]) => s === o.status);
  const judulSiap = {
    DIBAYAR: 'Menunggu tenant menerima',
    DITERIMA: `Mulai dibuat sebentar lagi`,
    DIPROSES: `Siap ±${o.estimasi_menit ?? '–'} menit lagi`,
    SIAP: 'Siap diambil sekarang!',
    SELESAI: 'Selamat makan!',
  }[o.status];
  const diDepan = ['DIBAYAR', 'DITERIMA', 'DIPROSES'].includes(o.status)
    ? (o.pesanan_di_depan > 0 ? `${o.pesanan_di_depan} di depanmu` : 'Kamu berikutnya') : '';

  return (
    <div className="hal">
      <header className="hd status-hd">
        <Gear ukuran={220} style={{ right: -70, top: -80 }} />
        <div className="bar-atas">
          <button type="button" className="cb gl" onClick={() => pergi('pesanan-saya')} aria-label="Kembali ke pesanan saya"><Ikon nama="kembali" /></button>
          <h1 className="judul">Status pesanan</h1>
          {!gagal && o.status !== 'SELESAI' && <span className="live"><i />Live</span>}
        </div>
      </header>

      <div className="status-tata">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card tiket-status">
            <div style={{ padding: '18px 20px 16px' }}>
              <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                <span className="mu kecil" style={{ fontWeight: 600 }}>Nomor antrean</span>
                <StatusChip status={o.status} />
              </div>
              <div className="nomor-besar" style={gagal ? { color: '#B9B6CC', textDecoration: 'line-through' } : undefined}>{kode}</div>
              <p className="mu kecil" style={{ marginTop: 6 }}>{o.tenant_nama} · {o.tenant_lokasi ?? 'Kantin Pusat ITS'}</p>
            </div>
            <div className="perf"><span className="notch" style={{ left: -11, top: -12 }} /><span className="notch" style={{ right: -11, top: -12 }} /></div>
            <div style={{ padding: '14px 20px 18px' }}>
              {gagal ? (
                <div className="row" style={{ gap: 12, color: 'var(--bad)' }}>
                  <Ikon nama="silang" ukuran={26} />
                  <span>
                    <b style={{ display: 'block' }}>{o.status === 'DITOLAK' ? 'Pesanan ditolak tenant' : 'Pesanan dibatalkan'}</b>
                    <span className="kecil">{o.status_bayar === 'REFUND' ? `Dana ${rupiah(o.total_harga + (o.layanan_direfund_di_tiket_ini ? o.biaya_layanan : 0))} dikembalikan${o.layanan_direfund_di_tiket_ini ? ', termasuk biaya layanan' : ''}.` : 'Tidak ada pembayaran yang ditarik.'}</span>
                  </span>
                </div>
              ) : (
                <>
                  <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                    <b style={{ fontSize: 19 }}>{judulSiap}</b>
                    <span className="mu kecil">{diDepan}</span>
                  </div>
                  <span className="progres in" style={{ marginTop: 10 }}><i style={{ width: `${PROGRES_STATUS[o.status]}%` }} /></span>
                </>
              )}
            </div>
          </div>

          <AnimasiStatus status={o.status} kode={kode} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Pesan onTutup={() => setGalat('')}>{galat}</Pesan>
          <Pesan tipe="info" onTutup={() => setInfo('')}>{info}</Pesan>

          {!gagal && (
            <div className="card stepper" aria-label="Riwayat status">
              {LANGKAH.map(([s, label, ikon], i) => {
                const kelas = i < posisi ? 'lewat' : i === posisi ? 'kini' : '';
                return (
                  <div key={s} className={`s ${kelas}`}>
                    <span className="bul">{kelas === 'lewat' ? <Ikon nama="centang" ukuran={16} tebal={3} /> : <Ikon nama={ikon} ukuran={15} />}</span>
                    <b>{label}</b>
                    <small>{s === 'DIBAYAR' && o.dibayar_pada ? jam(o.dibayar_pada) : kelas === 'kini' ? 'sekarang' : kelas === 'lewat' ? 'selesai' : '–'}</small>
                  </div>
                );
              })}
            </div>
          )}

          {saudara.length > 0 && (
            <div className="card" style={{ padding: 16 }}>
              <h2 style={{ fontSize: 15, marginBottom: 8 }}>Tiket lain di checkout ini</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {saudara.map((x) => (
                  <button key={x.id} type="button" className="row" onClick={() => pergi('status', { orderId: x.id })}
                    style={{ gap: 10, border: '1px solid var(--ln)', background: '#fff', borderRadius: 14, padding: '10px 12px', textAlign: 'left' }}>
                    <b style={{ fontSize: 18, color: 'var(--in)' }}>{kodeAntrean(x.tenant_id, x.nomor_antrean)}</b>
                    <span style={{ flex: 1, fontSize: 13 }}>{x.tenant_nama}</span>
                    <StatusChip status={x.status} />
                    <Ikon nama="kanan" ukuran={18} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {(BOLEH_CHAT.includes(o.status) || o.jumlah_pesan > 0) && (
            <div className="card kartu-chat">
              <Foto src={o.tenant_foto} alt="" />
              <span style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: 14 }}>{o.tenant_nama}</b>
                <span className="mu kecil">{BOLEH_CHAT.includes(o.status) ? 'Ada permintaan tambahan? Chat tenant.' : 'Lihat riwayat chat'}</span>
              </span>
              <button type="button" className="tombol-chat" onClick={() => setChatBuka(true)}>
                <Ikon nama="chat" ukuran={18} />Chat
                {o.pesan_belum_dibaca > 0 && <span className="titik" aria-label={`${o.pesan_belum_dibaca} pesan baru`}>{o.pesan_belum_dibaca}</span>}
              </button>
            </div>
          )}

          {o.status === 'SELESAI' && (o.ulasan ? (
            <div className="card" style={{ padding: 16 }}>
              <h2 style={{ fontSize: 17 }}>Ulasanmu</h2>
              <div className="row" style={{ gap: 8, marginTop: 8 }}><Bintang nilai={o.ulasan.bintang} ukuran={20} /><b>{o.ulasan.bintang}/5</b></div>
              {o.ulasan.komentar && <p className="mu" style={{ marginTop: 6, fontSize: 14 }}>“{o.ulasan.komentar}”</p>}
            </div>
          ) : (
            <form className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'stretch' }}
              onSubmit={(e) => { e.preventDefault(); jalankan(() => api.ulas(o.id, bintang, komentar), 'Terima kasih! Ulasanmu membantu tenant dan mahasiswa lain.'); }}>
              <div style={{ textAlign: 'center' }}>
                <h2 style={{ fontSize: 17 }}>Gimana pesanan dari {o.tenant_nama}?</h2>
                <p className="mu kecil">Nilaimu tampil sebagai rating tenant.</p>
              </div>
              <PilihBintang nilai={bintang} onUbah={setBintang} />
              <label className="fld">Komentar (opsional)
                <span className="box"><input maxLength={200} placeholder="Misal: porsinya pas, sambalnya mantap" value={komentar} onChange={(e) => setKomentar(e.target.value)} /></span>
              </label>
              <button type="submit" className="btn-y penuh" disabled={sibuk || !bintang}>Kirim ulasan</button>
            </form>
          ))}

          <div className="card" style={{ padding: 16 }}>
            <h2 style={{ fontSize: 17, marginBottom: 10 }}>Detail pesanan</h2>
            <RincianItem o={o} />
            <div className="rincian" style={{ marginTop: 8 }}>
              {o.jumlah_tiket > 1
                ? <div className="r total"><span className="mu">Bagian tenant ini · total checkout {rupiah(o.total_bayar)}</span><b>{rupiah(o.total_harga)}</b></div>
                : <div className="r total"><span className="mu">Total · QRIS</span><b>{rupiah(o.total_bayar)}</b></div>}
            </div>
          </div>

          {!gagal && o.status !== 'SELESAI' && (
            <div className="info-langit">
              <span className="ikon-putih"><Ikon nama="lokasi" /></span>
              <span>Ambil di <b>{o.tenant_lokasi ?? o.tenant_nama}</b>. Tunjukkan nomor <b>{kode}</b> ke tenant saat dipanggil.</span>
            </div>
          )}

          {BOLEH_BATAL.includes(o.status) ? (
            <button type="button" className="btn-r penuh" disabled={sibuk} onClick={batal}>Batalkan pesanan</button>
          ) : o.status === 'DIPROSES' || o.status === 'SIAP' ? (
            <p className="mu kecil row" style={{ gap: 8, justifyContent: 'center' }}><Ikon nama="gembok" ukuran={15} />Pesanan yang sudah diproses tidak bisa dibatalkan</p>
          ) : (
            <button type="button" className="btn-y penuh" onClick={() => pergi('tenants')}>Pesan lagi</button>
          )}
        </div>
      </div>

      {chatBuka && (
        <ChatPesanan user={user} orderId={o.id} lawan={o.tenant_nama} foto={o.tenant_foto}
          subjudul={`Pesanan ${kode} · ${o.tenant_lokasi ?? 'Kantin Pusat ITS'}`}
          onTutup={() => { setChatBuka(false); muat(); }} />
      )}
    </div>
  );
}
