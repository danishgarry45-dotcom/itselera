// DasborTenant.jsx
// Layar 06 referensi: antrean pesanan tenant dalam bentuk kanban.
// Hanya pesanan yang sudah DIBAYAR yang muncul (aturan 6). Tombol mengikuti urutan status:
// DIBAYAR → DITERIMA/DITOLAK → DIPROSES → SIAP → SELESAI (dengan verifikasi nomor antrean pembeli).

import { useState } from 'react';
import { api, rupiah, jam } from '../../api.js';
import { Ikon, Pesan, Memuat } from '../../components.jsx';
import ChatPesanan from '../../ChatPesanan.jsx';
import { usePolling, kodeAntrean, angkaAntrean, ribuan } from '../../util.js';

const KOLOM = [
  ['DIBAYAR', 'Pesanan baru', '#F5A524'],
  ['DITERIMA', 'Diterima', '#8B84F0'],
  ['DIPROSES', 'Diproses', '#2D1FB3'],
  ['SIAP', 'Siap diambil', '#0F7B4B'],
];

const hariIni = () => new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });

function KartuPesanan({ o, sibuk, onUbah, sekarang, onChat }) {
  const [tolak, setTolak] = useState(false);
  const [nomor, setNomor] = useState('');
  const kode = kodeAntrean(o.tenant_id, o.nomor_antrean);
  const menitLalu = (s) => Math.max(0, Math.round((sekarang - new Date(String(s).replace(' ', 'T'))) / 60000));

  return (
    <article className={`oc ${o.status === 'DIBAYAR' ? 'baru' : ''}`} aria-label={`Pesanan ${kode}`}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <span className="qn" style={o.status === 'SIAP' ? { color: 'var(--ok)' } : undefined}>{kode}</span>
        {o.status === 'DIBAYAR'
          ? <span className="chip c-ok">Lunas · {jam(o.dibayar_pada)}</span>
          : <span className="mu kecil">{o.status === 'SIAP' ? `Menunggu ${menitLalu(o.dibayar_pada)} mnt` : jam(o.dibayar_pada)}</span>}
      </div>
      <div className="it">
        {o.items.map((i) => <div key={i.id}>{i.menu_nama} ×{i.jumlah}</div>)}
      </div>
      {o.items.filter((i) => i.catatan).map((i) => (
        <div key={i.id} className="catatan">Catatan {i.menu_nama}: {i.catatan}</div>
      ))}
      <div className="row" style={{ marginTop: 8, gap: 8, justifyContent: 'space-between' }}>
        <span className="mu kecil" style={{ minWidth: 0 }}>{o.pemesan_nama} · NRP {o.pemesan_nrp}</span>
        <button type="button" className={`ib ${o.pesan_belum_dibaca > 0 ? 'aktif' : ''}`} onClick={() => onChat(o)}
          aria-label={`Chat dengan ${o.pemesan_nama}${o.pesan_belum_dibaca ? `, ${o.pesan_belum_dibaca} pesan baru` : ''}`}>
          <Ikon nama="chat" ukuran={17} />
          {o.pesan_belum_dibaca > 0 && <span className="titik">{o.pesan_belum_dibaca}</span>}
        </button>
      </div>
      {o.status === 'DIPROSES' && (
        <span className="progres in" style={{ marginTop: 10 }}><i style={{ width: '55%' }} /></span>
      )}
      {o.status !== 'SIAP' && (
        <div className="ft">
          <span>{o.status === 'DIPROSES' ? `Sisa ±${o.estimasi_menit ?? '–'} mnt` : `Estimasi ±${o.estimasi_menit ?? '–'} mnt`}</span>
          <b>{rupiah(o.total_harga)}</b>
        </div>
      )}

      {o.status === 'DIBAYAR' && (tolak ? (
        <div style={{ marginTop: 12 }}>
          <p className="kecil teks-merah" style={{ fontWeight: 600 }}>Tolak pesanan ini? Dana dikembalikan (refund) dan stok dipulihkan.</p>
          <div className="acts">
            <button type="button" className="btn-o" style={{ flex: 1 }} onClick={() => setTolak(false)}>Batal</button>
            <button type="button" className="btn-r" style={{ flex: 1 }} disabled={sibuk} onClick={() => onUbah(o, 'DITOLAK')}>Ya, tolak</button>
          </div>
        </div>
      ) : (
        <div className="acts">
          <button type="button" className="btn-r" style={{ flex: 1 }} onClick={() => setTolak(true)}>Tolak</button>
          <button type="button" className="btn-i" style={{ flex: 1.3 }} disabled={sibuk} onClick={() => onUbah(o, 'DITERIMA')}>Terima</button>
        </div>
      ))}
      {o.status === 'DITERIMA' && (
        <div className="acts"><button type="button" className="btn-i penuh" disabled={sibuk} onClick={() => onUbah(o, 'DIPROSES')}><Ikon nama="api" ukuran={16} />Mulai masak</button></div>
      )}
      {o.status === 'DIPROSES' && (
        <div className="acts"><button type="button" className="btn-i penuh" style={{ background: 'var(--ok)' }} disabled={sibuk} onClick={() => onUbah(o, 'SIAP')}><Ikon nama="centang" ukuran={16} />Siap diambil</button></div>
      )}
      {o.status === 'SIAP' && (
        <form style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); onUbah(o, 'SELESAI', angkaAntrean(nomor)); }}>
          <label className="fld" style={{ fontSize: 12 }}>
            Nomor dari pembeli
            <span className="box" style={{ minHeight: 42 }}>
              <input placeholder={`${kode.slice(0, 2)}…`} value={nomor} onChange={(e) => setNomor(e.target.value)} style={{ padding: '8px 0' }} />
            </span>
          </label>
          <button type="submit" className="btn-o penuh" style={{ marginTop: 10, height: 42, borderColor: 'var(--in)', color: 'var(--in)' }} disabled={sibuk || !nomor.trim()}>
            Verifikasi &amp; selesai
          </button>
        </form>
      )}
    </article>
  );
}

export default function DasborTenant({ user }) {
  const [pesanan, setPesanan] = useState(null);
  const [rekap, setRekap] = useState(null);
  const [galat, setGalat] = useState('');
  const [info, setInfo] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [cari, setCari] = useState('');
  const [sekarang, setSekarang] = useState(() => Date.now());
  const [chat, setChat] = useState(null); // pesanan yang chat-nya sedang dibuka

  const muat = () => {
    setSekarang(Date.now());
    api.pesananTenant().then(setPesanan).catch((e) => setGalat(e.message));
    api.rekapTenant().then(setRekap).catch(() => {});
  };
  usePolling(muat, 5000);

  const ubah = async (o, status, verifikasi) => {
    setGalat(''); setInfo(''); setSibuk(true);
    try {
      await api.ubahStatus(o.id, status, verifikasi);
      const kode = kodeAntrean(o.tenant_id, o.nomor_antrean);
      setInfo({ DITERIMA: `${kode} diterima.`, DITOLAK: `${kode} ditolak, dana dikembalikan.`, DIPROSES: `${kode} mulai dimasak.`, SIAP: `${kode} siap diambil. Pembeli melihat status ini di HP-nya.`, SELESAI: `${kode} selesai diserahkan.` }[status]);
      muat();
    } catch (e) {
      setGalat(e.message);
    } finally {
      setSibuk(false);
    }
  };

  if (!pesanan) return galat ? <Pesan>{galat}</Pesan> : <Memuat />;

  const kunci = cari.trim().toUpperCase();
  const cocok = (o) => !kunci || kodeAntrean(o.tenant_id, o.nomor_antrean).includes(kunci) || String(o.nomor_antrean) === kunci;
  const aktif = pesanan.filter((o) => ['DIBAYAR', 'DITERIMA', 'DIPROSES'].includes(o.status));
  const rataTunggu = aktif.length ? Math.round(aktif.reduce((s, o) => s + (o.estimasi_menit ?? 0), 0) / aktif.length) : 0;
  const selesai = pesanan.filter((o) => ['SELESAI', 'DITOLAK', 'DIBATALKAN'].includes(o.status));
  const belumDibaca = pesanan.reduce((n, o) => n + (o.pesan_belum_dibaca ?? 0), 0);

  return (
    <>
      <div className="mh">
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1>Antrean pesanan</h1>
          <p className="mu" style={{ fontSize: 13 }}>{hariIni()} · diperbarui tiap 5 detik</p>
        </div>
        <label className="srch">
          <Ikon nama="cari" className="mu" />
          <input aria-label="Cari nomor antrean" placeholder="Cari nomor antrean…" value={cari} onChange={(e) => setCari(e.target.value)} />
        </label>
      </div>

      <div className="stats">
        <div className="stat utama"><span className="si"><Ikon nama="struk" /></span><span><span className="l">Pesanan hari ini</span><span className="v">{rekap?.jumlah_pesanan ?? '–'}</span></span></div>
        <div className="stat"><span className="si" style={{ background: 'var(--okt)', color: 'var(--ok)' }}><Ikon nama="uang" /></span><span><span className="l">Pendapatan</span><span className="v">{rekap ? ribuan(rekap.pendapatan) : '–'}</span></span></div>
        <div className="stat"><span className="si" style={{ background: 'var(--lot)', color: '#8A6200' }}><Ikon nama="jam" /></span><span><span className="l">Rata-rata tunggu</span><span className="v">{rataTunggu} mnt</span></span></div>
        <div className="stat"><span className="si" style={{ background: 'var(--skyt)', color: '#1C6E96' }}><Ikon nama="api" /></span><span><span className="l">Menu terlaris</span><span className="v" style={{ fontSize: 16, lineHeight: 1.25 }}>{rekap?.terlaris?.[0]?.nama ?? 'Belum ada'}</span></span></div>
      </div>

      <Pesan onTutup={() => setGalat('')}>{galat}</Pesan>
      <Pesan tipe="info" onTutup={() => setInfo('')}>{info}</Pesan>
      {belumDibaca > 0 && <Pesan tipe="kuning">Ada {belumDibaca} pesan baru dari pembeli. Tekan ikon chat merah di kartu pesanan.</Pesan>}

      <div className="kan">
        {KOLOM.map(([status, judul, warna]) => {
          const isi = pesanan.filter((o) => o.status === status && cocok(o));
          return (
            <section key={status} className="col" aria-label={judul}>
              <h2><i style={{ background: warna }} />{judul}<em>{isi.length}</em></h2>
              {isi.map((o) => <KartuPesanan key={o.id} o={o} sibuk={sibuk} onUbah={ubah} sekarang={sekarang} onChat={setChat} />)}
              {isi.length === 0 && <p className="kosong-kecil">Kosong</p>}
            </section>
          );
        })}
      </div>

      {selesai.length > 0 && (
        <div className="panel">
          <h2 style={{ fontSize: 17, padding: '16px 18px 4px' }}>Sudah ditutup hari ini</h2>
          <div className="gulir">
            <table className="mt">
              <thead><tr><th>Nomor</th><th>Pembeli</th><th>Isi</th><th>Total</th><th>Status</th><th>Chat</th></tr></thead>
              <tbody>
                {selesai.slice().reverse().map((o) => (
                  <tr key={o.id}>
                    <th>{kodeAntrean(o.tenant_id, o.nomor_antrean)}</th>
                    <td>{o.pemesan_nama}</td>
                    <td className="redup">{o.items.map((i) => `${i.menu_nama} ×${i.jumlah}`).join(', ')}</td>
                    <td>{rupiah(o.total_harga)}</td>
                    <td><span className={`chip ${o.status === 'SELESAI' ? 'c-ok' : 'c-bad'}`}>{o.status === 'SELESAI' ? 'Selesai' : o.status === 'DITOLAK' ? 'Ditolak' : 'Dibatalkan'}</span></td>
                    <td>{o.jumlah_pesan > 0 ? <button type="button" className="ib" onClick={() => setChat(o)} aria-label={`Riwayat chat ${o.pemesan_nama}`}><Ikon nama="chat" ukuran={16} /></button> : <span className="mu">–</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {chat && (
        <ChatPesanan user={user} orderId={chat.id} lawan={chat.pemesan_nama}
          subjudul={`Pesanan ${kodeAntrean(chat.tenant_id, chat.nomor_antrean)} · NRP ${chat.pemesan_nrp}`}
          onTutup={() => { setChat(null); muat(); }} />
      )}
    </>
  );
}
