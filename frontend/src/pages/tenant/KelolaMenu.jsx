// KelolaMenu.jsx
// Layar 07 referensi: CRUD tabel utama (menus). Tabel dengan filter dan pencarian, form ubah di samping.
// Form sengaja tidak membatasi angka di peramban; backend yang menolak masukan tidak valid,
// lalu pesannya ditampilkan di bawah kolom yang salah (misalnya "Stok harus bilangan bulat, minimal 0.").

import { useState } from 'react';
import { api, rupiah } from '../../api.js';
import { Pesan, Memuat, Foto, Ikon, PilihFoto, Toggle, Chip } from '../../components.jsx';
import { usePolling, KATEGORI, STOK_MENIPIS } from '../../util.js';

const FORM_KOSONG = { nama: '', deskripsi: '', kategori: 'Makanan', harga: '', stok: '', waktu_persiapan_menit: '5', tersedia: true, foto: '' };

// Kolom mana yang dimaksud pesan galat dari backend.
function kolomGalat(pesan) {
  const p = pesan.toLowerCase();
  if (p.startsWith('nama')) return 'nama';
  if (p.startsWith('harga')) return 'harga';
  if (p.startsWith('stok')) return 'stok';
  if (p.startsWith('waktu')) return 'waktu';
  if (p.startsWith('deskripsi')) return 'deskripsi';
  return 'umum';
}

function statusMenu(m) {
  if (!m.tersedia) return ['Nonaktif', 'gr'];
  if (m.stok === 0) return ['Stok habis', 'bad'];
  if (m.stok <= STOK_MENIPIS) return ['Stok menipis', 'lo'];
  return ['Tersedia', 'ok'];
}

export default function KelolaMenu({ user }) {
  const [menus, setMenus] = useState(null);
  const [form, setForm] = useState(null); // null = form tertutup
  const [idUbah, setIdUbah] = useState(null);
  const [idHapus, setIdHapus] = useState(null);
  const [galat, setGalat] = useState('');
  const [galatForm, setGalatForm] = useState(null); // { kolom, pesan }
  const [info, setInfo] = useState('');
  const [filter, setFilter] = useState('Semua');
  const [cari, setCari] = useState('');

  const muat = () => api.menuTenant(user.tenant_id).then(setMenus).catch((e) => setGalat(e.message));
  usePolling(muat, 15000);

  const angka = (v) => (v === '' ? '' : Number(v));
  const isiData = () => ({ ...form, harga: angka(form.harga), stok: angka(form.stok), waktu_persiapan_menit: angka(form.waktu_persiapan_menit) });
  const ubahForm = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Di HP form berada di bawah tabel: gulir ke sana.
  const keForm = () => setTimeout(() => {
    if (window.innerWidth < 900) document.getElementById('form-menu')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 50);
  const bukaTambah = () => { setIdUbah(null); setForm(FORM_KOSONG); setGalatForm(null); keForm(); };
  const bukaUbah = (m) => {
    setIdUbah(m.id);
    setForm({ nama: m.nama, deskripsi: m.deskripsi ?? '', kategori: m.kategori, harga: String(m.harga), stok: String(m.stok),
      waktu_persiapan_menit: String(m.waktu_persiapan_menit), tersedia: m.tersedia, foto: m.foto ?? '' });
    setGalatForm(null);
    keForm();
  };

  const simpan = async (e) => {
    e.preventDefault();
    setGalatForm(null); setInfo('');
    try {
      if (idUbah) await api.ubahMenu(idUbah, isiData());
      else await api.tambahMenu(isiData());
      setInfo(`Menu "${form.nama}" ${idUbah ? 'diperbarui' : 'ditambahkan'}. Perubahan langsung terlihat oleh mahasiswa.`);
      setForm(null); setIdUbah(null);
      muat();
    } catch (err) {
      setGalatForm({ kolom: kolomGalat(err.message), pesan: err.message });
    }
  };

  // Menu yang sudah punya riwayat atau dipakai pesanan aktif ditolak backend (409); tawarkan menonaktifkan.
  const hapus = async (m) => {
    setGalat(''); setInfo(''); setIdHapus(null);
    try {
      await api.hapusMenu(m.id);
      setInfo(`Menu "${m.nama}" dihapus.`);
      if (idUbah === m.id) setForm(null);
      muat();
    } catch (err) {
      if (m.tersedia) {
        try {
          await api.ubahMenu(m.id, { ...m, tersedia: false });
          setGalat(`${m.nama} tidak bisa dihapus (${err.message.replace(/\.$/, '').toLowerCase()}), jadi menu ini dinonaktifkan.`);
          muat();
          return;
        } catch { /* tampilkan galat asli */ }
      }
      setGalat(err.message);
    }
  };

  if (!menus) return galat ? <Pesan>{galat}</Pesan> : <Memuat />;

  const hitung = {
    Semua: menus.length,
    Tersedia: menus.filter((m) => statusMenu(m)[0] === 'Tersedia').length,
    'Stok menipis': menus.filter((m) => m.tersedia && m.stok <= STOK_MENIPIS).length,
    Nonaktif: menus.filter((m) => !m.tersedia).length,
  };
  const kunci = cari.trim().toLowerCase();
  const tampil = menus.filter((m) => {
    if (kunci && !m.nama.toLowerCase().includes(kunci)) return false;
    if (filter === 'Tersedia') return statusMenu(m)[0] === 'Tersedia';
    if (filter === 'Stok menipis') return m.tersedia && m.stok <= STOK_MENIPIS;
    if (filter === 'Nonaktif') return !m.tersedia;
    return true;
  });
  const g = (k) => (galatForm?.kolom === k ? galatForm.pesan : '');

  return (
    <>
      <div className="mh">
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1>Kelola menu</h1>
          <p className="mu" style={{ fontSize: 13 }}>Perubahan langsung terlihat oleh mahasiswa.</p>
        </div>
        <button type="button" className="btn-y" onClick={bukaTambah}><Ikon nama="tambah" tebal={2.6} />Tambah menu</button>
      </div>

      <Pesan tipe="kuning" onTutup={() => setGalat('')}>{galat}</Pesan>
      <Pesan tipe="info" onTutup={() => setInfo('')}>{info}</Pesan>

      <div className="dua-kolom">
        <div className="panel lebar">
          <div className="filter-baris">
            {Object.entries(hitung).map(([nama, n]) => (
              <button key={nama} type="button" className={`chip-pilih ${filter === nama ? 'on' : ''}`} onClick={() => setFilter(nama)}>
                {nama}{filter === nama ? ` · ${n}` : ''}
              </button>
            ))}
            <label className="srch" style={{ height: 38, flex: '1 1 180px' }}>
              <Ikon nama="cari" ukuran={16} className="mu" />
              <input aria-label="Cari menu" placeholder="Cari menu…" value={cari} onChange={(e) => setCari(e.target.value)} />
            </label>
          </div>
          <div className="gulir">
            <table className="mt">
              <thead><tr><th>Menu</th><th>Harga</th><th>Stok</th><th>Waktu siap</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {tampil.map((m) => {
                  const [label, jenis] = statusMenu(m);
                  return (
                    <tr key={m.id} className={idUbah === m.id ? 'sel' : ''} style={idUbah === m.id ? { boxShadow: 'inset 3px 0 0 var(--in)' } : undefined}>
                      <th className={m.tersedia ? '' : 'redup'}>
                        <span className="sel-menu"><Foto src={m.foto} alt={m.nama} kategori={m.kategori} /><span>{m.nama}<span className="mu kecil" style={{ display: 'block', fontWeight: 500 }}>{m.kategori}</span></span></span>
                      </th>
                      <td className={m.tersedia ? '' : 'redup'}>{rupiah(m.harga)}</td>
                      <td style={{ fontWeight: 700, color: m.stok === 0 ? 'var(--bad)' : m.stok <= STOK_MENIPIS ? '#8A6200' : undefined }}>{m.stok}</td>
                      <td className={m.tersedia ? '' : 'redup'}>{m.waktu_persiapan_menit} mnt</td>
                      <td><Chip jenis={jenis}>{label}</Chip></td>
                      <td>
                        {idHapus === m.id ? (
                          <span className="row" style={{ gap: 6 }}>
                            <button type="button" className="btn-r btn-kecil" onClick={() => hapus(m)}>Hapus</button>
                            <button type="button" className="tautan" onClick={() => setIdHapus(null)}>Batal</button>
                          </span>
                        ) : (
                          <span className="row" style={{ gap: 8 }}>
                            <button type="button" className={`ib ${idUbah === m.id ? 'aktif' : ''}`} onClick={() => bukaUbah(m)} aria-label={`Ubah ${m.nama}`}><Ikon nama="edit" ukuran={16} /></button>
                            <button type="button" className="ib merah" onClick={() => setIdHapus(m.id)} aria-label={`Hapus ${m.nama}`}><Ikon nama="hapus" ukuran={16} /></button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {tampil.length === 0 && <tr><td colSpan={6} className="mu" style={{ textAlign: 'center', padding: 28 }}>Tidak ada menu yang cocok.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel sempit">
          {form ? (
            <form id="form-menu" className="form-panel" noValidate onSubmit={simpan}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h2>{idUbah ? 'Ubah menu' : 'Tambah menu'}</h2>
                {idUbah && <Chip jenis="in">ID #{idUbah}</Chip>}
              </div>
              <PilihFoto nilai={form.foto} kategori={form.kategori} onUbah={(foto) => setForm({ ...form, foto })} />
              <label className="fld">Nama menu<span className={`box ${g('nama') ? 'err' : ''}`}><input value={form.nama} onChange={ubahForm('nama')} /></span>{g('nama') && <small>{g('nama')}</small>}</label>
              <label className="fld">Deskripsi singkat<span className={`box ${g('deskripsi') ? 'err' : ''}`}><input value={form.deskripsi} onChange={ubahForm('deskripsi')} placeholder="Nasi, ayam geprek, sambal" /></span>{g('deskripsi') && <small>{g('deskripsi')}</small>}</label>
              <div className="baris-2">
                <label className="fld">Kategori<span className="box"><select value={form.kategori} onChange={ubahForm('kategori')}>{KATEGORI.map((k) => <option key={k}>{k}</option>)}</select></span></label>
                <label className="fld">Harga (Rp)<span className={`box ${g('harga') ? 'err' : ''}`}><input type="number" value={form.harga} onChange={ubahForm('harga')} /></span>{g('harga') && <small>{g('harga')}</small>}</label>
              </div>
              <div className="baris-2">
                <label className="fld">Stok<span className={`box ${g('stok') ? 'err' : ''}`}><input type="number" value={form.stok} onChange={ubahForm('stok')} /></span>{g('stok') && <small>{g('stok')}</small>}</label>
                <label className="fld">Waktu siap (mnt)<span className={`box ${g('waktu') ? 'err' : ''}`}><input type="number" value={form.waktu_persiapan_menit} onChange={ubahForm('waktu_persiapan_menit')} /></span>{g('waktu') && <small>{g('waktu')}</small>}</label>
              </div>
              <div className="pengaturan-toggle">
                <span style={{ fontSize: 13, fontWeight: 600 }}>Tampilkan ke mahasiswa<span className="mu" style={{ display: 'block', fontSize: 11.5, fontWeight: 500 }}>Kolom <code>tersedia</code></span></span>
                <Toggle nyala={form.tersedia} onUbah={() => setForm({ ...form, tersedia: !form.tersedia })} label="Tampilkan ke mahasiswa" />
              </div>
              {galatForm?.kolom === 'umum' && <Pesan>{galatForm.pesan}</Pesan>}
              <div className="baris-2">
                <button type="button" className="btn-o" onClick={() => { setForm(null); setIdUbah(null); }}>Batal</button>
                <button type="submit" className="btn-i">{idUbah ? 'Simpan' : 'Tambah'}</button>
              </div>
            </form>
          ) : (
            <div className="form-panel" style={{ alignItems: 'center', textAlign: 'center', padding: '34px 20px' }}>
              <span className="kosong" style={{ padding: 0 }}><span className="bulat"><Ikon nama="edit" ukuran={28} /></span></span>
              <b>Pilih menu untuk diubah</b>
              <span className="mu kecil">Tekan ikon pensil di tabel, atau tambah menu baru.</span>
              <button type="button" className="btn-y btn-kecil" onClick={bukaTambah}><Ikon nama="tambah" ukuran={16} />Tambah menu</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
