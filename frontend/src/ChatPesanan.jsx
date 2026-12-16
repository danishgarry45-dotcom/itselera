// ChatPesanan.jsx
// Chat per pesanan antara mahasiswa pembeli dan tenant, seperti chat dengan driver di aplikasi ojek online.
// Diperbarui otomatis tiap 3 detik. Balasan cepat menyesuaikan siapa yang membuka chat.
// Chat bisa dikirim sejak pesanan dibayar sampai siap diambil; setelah itu hanya bisa dibaca.

import { useEffect, useRef, useState } from 'react';
import { api, jam } from './api.js';
import { Ikon, Pesan, Memuat, Foto } from './components.jsx';
import { usePolling } from './util.js';

const BALASAN_CEPAT = {
  MAHASISWA: ['Sambalnya dipisah ya', 'Tidak pakai es', 'Saya on the way ke kantin', 'Sudah sampai di depan stand'],
  TENANT: ['Pesanan sedang dibuat ya', 'Maaf, stok habis. Mau diganti menu lain?', 'Pesanan sudah siap, silakan diambil', 'Mohon tunjukkan nomor antrean'],
};

export default function ChatPesanan({ user, orderId, lawan, subjudul, foto, onTutup }) {
  const [data, setData] = useState(null);
  const [isi, setIsi] = useState('');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const bawah = useRef(null);
  // Tanggal lokal (YYYY-MM-DD) untuk pemisah "Hari ini".
  const [hariIni] = useState(() => new Date().toLocaleDateString('sv-SE'));

  const muat = () => api.chat(orderId).then(setData).catch((e) => setGalat(e.message));
  usePolling(muat, 3000, [orderId]);

  const jumlah = data?.pesan.length ?? 0;
  useEffect(() => { bawah.current?.scrollIntoView({ block: 'end' }); }, [jumlah]);
  useEffect(() => {
    const tutup = (e) => { if (e.key === 'Escape') onTutup(); };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [onTutup]);

  const kirim = async (teks) => {
    const kata = teks.trim();
    if (!kata) return;
    setGalat(''); setSibuk(true);
    try {
      const m = await api.kirimChat(orderId, kata);
      setData((d) => ({ ...d, pesan: [...d.pesan, m] }));
      setIsi('');
    } catch (e) {
      setGalat(e.message);
      muat();
    } finally {
      setSibuk(false);
    }
  };


  return (
    <div className="modal-latar" onMouseDown={(e) => { if (e.target === e.currentTarget) onTutup(); }}>
      <section className="modal chat" role="dialog" aria-modal="true" aria-label={`Chat dengan ${lawan}`}>
        <header className="chat-kepala">
          <button type="button" className="cb gl" onClick={onTutup} aria-label="Tutup chat"><Ikon nama="kembali" /></button>
          {foto !== undefined && <Foto src={foto} alt="" className="chat-foto" />}
          <span className="chat-judul">
            <b>{lawan}</b>
            <span>{subjudul}</span>
          </span>
        </header>

        <div className="chat-isi" aria-live="polite">
          {!data ? <Memuat /> : (
            <>
              <p className="chat-info"><Ikon nama="gembok" ukuran={13} />Chat ini hanya bisa dibaca kamu dan {user.role === 'TENANT' ? 'pembeli' : 'tenant'}. Jangan kirim data pribadi seperti kata sandi.</p>
              {data.pesan.length === 0 && (
                <p className="chat-kosong">Belum ada pesan. {user.role === 'TENANT' ? 'Kabari pembeli kalau ada kendala pesanan.' : 'Punya permintaan tambahan? Tulis di sini.'}</p>
              )}
              {data.pesan.map((m, i) => {
                const tgl = String(m.dibuat_pada).slice(0, 10);
                const tglSebelum = i > 0 ? String(data.pesan.at(i - 1).dibuat_pada).slice(0, 10) : null;
                return (
                  <div key={m.id} style={{ display: 'contents' }}>
                    {tgl !== tglSebelum && <p className="chat-tanggal">{tgl === hariIni ? 'Hari ini' : tgl}</p>}
                    <div className={`gelembung ${m.milik_saya ? 'saya' : 'lawan'}`}>
                      <span>{m.isi}</span>
                      <small>
                        {jam(m.dibuat_pada)}
                        {m.milik_saya && <span className={m.dibaca ? 'dibaca' : ''} aria-label={m.dibaca ? 'Sudah dibaca' : 'Terkirim'}>
                          <Ikon nama="centang" ukuran={12} tebal={2.6} />{m.dibaca && <Ikon nama="centang" ukuran={12} tebal={2.6} style={{ marginLeft: -7 }} />}
                        </span>}
                      </small>
                    </div>
                  </div>
                );
              })}
              <div ref={bawah} />
            </>
          )}
        </div>

        <footer className="chat-kaki">
          <Pesan onTutup={() => setGalat('')}>{galat}</Pesan>
          {data && !data.boleh_kirim ? (
            <p className="mu kecil row" style={{ gap: 6, justifyContent: 'center', padding: '6px 0' }}>
              <Ikon nama="gembok" ukuran={14} />
              {data.status === 'MENUNGGU_BAYAR' ? 'Chat terbuka setelah pesanan dibayar.' : 'Pesanan sudah ditutup. Riwayat chat tetap bisa dibaca.'}
            </p>
          ) : (
            <>
              <div className="chips">
                {BALASAN_CEPAT[user.role]?.map((b) => (
                  <button key={b} type="button" className="chip-pilih" disabled={sibuk} onClick={() => kirim(b)}>{b}</button>
                ))}
              </div>
              <form className="chat-tulis" onSubmit={(e) => { e.preventDefault(); kirim(isi); }}>
                <input aria-label="Tulis pesan" placeholder="Tulis pesan…" maxLength={300} value={isi} onChange={(e) => setIsi(e.target.value)} />
                <button type="submit" className="tombol-kirim" disabled={sibuk || !isi.trim()} aria-label="Kirim"><Ikon nama="kirim" /></button>
              </form>
            </>
          )}
        </footer>
      </section>
    </div>
  );
}
