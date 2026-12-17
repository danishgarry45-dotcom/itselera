// KelolaTenant.jsx
// Admin menambah, mengubah, menghapus, membuka, atau menutup tenant, termasuk foto sampulnya.
// Menambah tenant sekaligus membuat akun login TENANT untuknya. Tata letak: tabel + form di samping.

import { useState } from 'react';
import { api } from '../../api.js';
import { Pesan, Memuat, Foto, Ikon, PilihFoto, Toggle, Chip } from '../../components.jsx';
import { usePolling } from '../../util.js';

const FORM_KOSONG = { nama: '', lokasi: '', jam_buka: '07:00', jam_tutup: '16:00', kapasitas_paralel: '2', email: '', password: '', foto: '' };

export default function KelolaTenant() {
  const [tenants, setTenants] = useState(null);
  const [form, setForm] = useState(null);
  const [idUbah, setIdUbah] = useState(null);
  const [idHapus, setIdHapus] = useState(null);
  const [galat, setGalat] = useState('');
  const [galatForm, setGalatForm] = useState('');
  const [info, setInfo] = useState('');

  const muat = () => api.daftarTenant().then(setTenants).catch((e) => setGalat(e.message));
  usePolling(muat, 15000);

  const ubahForm = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const keForm = () => setTimeout(() => {
    if (window.innerWidth < 900) document.getElementById('form-tenant')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 50);

  const simpan = async (e) => {
    e.preventDefault();
    setGalatForm(''); setInfo('');
    const data = { ...form, kapasitas_paralel: form.kapasitas_paralel === '' ? '' : Number(form.kapasitas_paralel) };
    try {
      if (idUbah) await api.ubahTenant(idUbah, data);
      else await api.tambahTenant(data);
      setInfo(idUbah ? `Tenant "${form.nama}" diperbarui.` : `Tenant "${form.nama}" ditambahkan. Akun login: ${form.email}.`);
      setForm(null); setIdUbah(null);
      muat();
    } catch (err) {
      setGalatForm(err.message);
    }
  };

  const bukaTambah = () => { setIdUbah(null); setForm(FORM_KOSONG); setGalatForm(''); keForm(); };
  const bukaUbah = (t) => {
    setIdUbah(t.id);
    setForm({ nama: t.nama, lokasi: t.lokasi ?? '', jam_buka: t.jam_buka ?? '', jam_tutup: t.jam_tutup ?? '',
      kapasitas_paralel: String(t.kapasitas_paralel), email: '', password: '', foto: t.foto ?? '' });
    setGalatForm('');
    keForm();
  };

  const aksi = async (fn, pesan) => {
    setGalat(''); setInfo(''); setIdHapus(null);
    try { await fn(); setInfo(pesan); muat(); } catch (err) { setGalat(err.message); }
  };

  if (!tenants) return galat ? <Pesan>{galat}</Pesan> : <Memuat />;

  return (
    <>
      <div className="mh">
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1>Kelola tenant</h1>
          <p className="mu" style={{ fontSize: 13 }}>Tambah tenant baru sekaligus akun login-nya, atur jam, kapasitas, dan foto sampul.</p>
        </div>
        <button type="button" className="btn-y" onClick={bukaTambah}><Ikon nama="tambah" tebal={2.6} />Tambah tenant</button>
      </div>
      <Pesan onTutup={() => setGalat('')}>{galat}</Pesan>
      <Pesan tipe="info" onTutup={() => setInfo('')}>{info}</Pesan>

      <div className="dua-kolom">
        <div className="panel lebar">
          <div className="gulir">
            <table className="mt">
              <thead><tr><th>Tenant</th><th>Jam</th><th>Kapasitas</th><th>Menu</th><th>Buka</th><th>Aksi</th></tr></thead>
              <tbody>
                {tenants.map((t) => (
                  <tr key={t.id} className={idUbah === t.id ? 'sel' : ''}>
                    <th><span className="sel-menu"><Foto src={t.foto} alt={t.nama} /><span>{t.nama}<span className="mu kecil" style={{ display: 'block', fontWeight: 500 }}>{t.lokasi ?? '–'}</span></span></span></th>
                    <td>{t.jam_buka ?? '–'}–{t.jam_tutup ?? '–'}</td>
                    <td>{t.kapasitas_paralel}</td>
                    <td>{t.jumlah_menu}</td>
                    <td><Toggle nyala={t.status_buka} label={`${t.status_buka ? 'Tutup' : 'Buka'} ${t.nama}`}
                      onUbah={() => aksi(() => api.ubahStatusToko(t.id, !t.status_buka), `${t.nama} ${t.status_buka ? 'ditutup' : 'dibuka'}.`)} /></td>
                    <td>
                      {idHapus === t.id ? (
                        <span className="row" style={{ gap: 6 }}>
                          <button type="button" className="btn-r btn-kecil" onClick={() => aksi(() => api.hapusTenant(t.id), `${t.nama} dihapus.`)}>Hapus</button>
                          <button type="button" className="tautan" onClick={() => setIdHapus(null)}>Batal</button>
                        </span>
                      ) : (
                        <span className="row" style={{ gap: 8 }}>
                          <button type="button" className={`ib ${idUbah === t.id ? 'aktif' : ''}`} onClick={() => bukaUbah(t)} aria-label={`Ubah ${t.nama}`}><Ikon nama="edit" ukuran={16} /></button>
                          <button type="button" className="ib merah" onClick={() => setIdHapus(t.id)} aria-label={`Hapus ${t.nama}`}><Ikon nama="hapus" ukuran={16} /></button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel sempit">
          {form ? (
            <form id="form-tenant" className="form-panel" noValidate onSubmit={simpan}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h2>{idUbah ? 'Ubah tenant' : 'Tambah tenant'}</h2>
                {idUbah && <Chip jenis="in">ID #{idUbah}</Chip>}
              </div>
              <PilihFoto nilai={form.foto} onUbah={(foto) => setForm({ ...form, foto })} />
              <label className="fld">Nama tenant<span className="box"><input value={form.nama} onChange={ubahForm('nama')} /></span></label>
              <label className="fld">Lokasi<span className="box"><input value={form.lokasi} onChange={ubahForm('lokasi')} placeholder="Lantai 1 · Stand 08" /></span></label>
              <div className="baris-2">
                <label className="fld">Jam buka<span className="box"><input value={form.jam_buka} onChange={ubahForm('jam_buka')} placeholder="07:00" /></span></label>
                <label className="fld">Jam tutup<span className="box"><input value={form.jam_tutup} onChange={ubahForm('jam_tutup')} placeholder="16:00" /></span></label>
              </div>
              <label className="fld">Kapasitas paralel (pesanan sekaligus)<span className="box"><input type="number" value={form.kapasitas_paralel} onChange={ubahForm('kapasitas_paralel')} /></span></label>
              {!idUbah && (
                <>
                  <label className="fld">Email akun tenant<span className="box"><Ikon nama="surat" ukuran={18} className="mu" /><input type="email" value={form.email} onChange={ubahForm('email')} placeholder="tenant5@itselera.id" /></span></label>
                  <label className="fld">Password awal<span className="box"><Ikon nama="gembok" ukuran={18} className="mu" /><input type="password" value={form.password} onChange={ubahForm('password')} autoComplete="new-password" /></span></label>
                </>
              )}
              <Pesan onTutup={() => setGalatForm('')}>{galatForm}</Pesan>
              <div className="baris-2">
                <button type="button" className="btn-o" onClick={() => { setForm(null); setIdUbah(null); }}>Batal</button>
                <button type="submit" className="btn-i">{idUbah ? 'Simpan' : 'Tambah'}</button>
              </div>
            </form>
          ) : (
            <div className="form-panel" style={{ alignItems: 'center', textAlign: 'center', padding: '34px 20px' }}>
              <span className="kosong" style={{ padding: 0 }}><span className="bulat"><Ikon nama="toko" ukuran={28} /></span></span>
              <b>Pilih tenant untuk diubah</b>
              <span className="mu kecil">Tekan ikon pensil di tabel, atau tambah tenant baru beserta akunnya.</span>
              <button type="button" className="btn-y btn-kecil" onClick={bukaTambah}><Ikon nama="tambah" ukuran={16} />Tambah tenant</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
