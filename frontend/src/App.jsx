// App.jsx
// Lapis 1: frontend React ITSelera. Mengatur login, halaman per role, dan keranjang.
// Tanpa login: tamu bisa melihat tenant, menu, dan mengisi keranjang. Saat checkout baru diminta masuk,
// lalu kembali ke keranjang (alur dari referensi UI). Akun TENANT dan ADMIN langsung ke dasbornya.

import { useEffect, useState } from 'react';
import { api, simpanToken, ambilToken } from './api.js';
import { Memuat, Logo, Ikon, Gear, LogoITS, Chip, Toggle } from './components.jsx';
import { usePolling } from './util.js';
import Masuk from './pages/Masuk.jsx';
import Beranda from './pages/mahasiswa/Beranda.jsx';
import DaftarTenant from './pages/mahasiswa/DaftarTenant.jsx';
import MenuTenant from './pages/mahasiswa/MenuTenant.jsx';
import Keranjang from './pages/mahasiswa/Keranjang.jsx';
import StatusPesanan from './pages/mahasiswa/StatusPesanan.jsx';
import Bayar from './pages/mahasiswa/Bayar.jsx';
import PesananSaya from './pages/mahasiswa/PesananSaya.jsx';
import DasborTenant from './pages/tenant/DasborTenant.jsx';
import KelolaMenu from './pages/tenant/KelolaMenu.jsx';
import RekapTenant from './pages/tenant/RekapTenant.jsx';
import DasborAdmin from './pages/admin/DasborAdmin.jsx';
import KelolaTenant from './pages/admin/KelolaTenant.jsx';
import Transaksi from './pages/admin/Transaksi.jsx';
import './App.css';

// Siapa yang boleh membuka tiap halaman (null = tamu).
const HAK_AKSES = {
  beranda: [null, 'MAHASISWA'],
  tenants: [null, 'MAHASISWA'],
  menu: [null, 'MAHASISWA'],
  keranjang: [null, 'MAHASISWA'],
  status: ['MAHASISWA'],
  bayar: ['MAHASISWA'],
  'pesanan-saya': ['MAHASISWA'],
  masuk: [null],
  'tenant-antrean': ['TENANT'],
  'tenant-menu': ['TENANT'],
  'tenant-rekap': ['TENANT'],
  'admin-dasbor': ['ADMIN'],
  'admin-tenant': ['ADMIN'],
  'admin-transaksi': ['ADMIN'],
};

// Halaman pertama setelah login, sesuai role (seperti owner → Dashboard di acuan Flexi GameSeat).
function halamanAwal(user) {
  if (user?.role === 'TENANT') return { nama: 'tenant-antrean' };
  if (user?.role === 'ADMIN') return { nama: 'admin-dasbor' };
  return { nama: 'beranda' };
}

const NAV_MHS = [['beranda', 'Beranda', 'beranda'], ['tenants', 'Tenant', 'toko'], ['pesanan-saya', 'Pesanan', 'struk']];
const NAV_PANEL = {
  TENANT: [['tenant-antrean', 'Antrean pesanan', 'struk'], ['tenant-menu', 'Kelola menu', 'mangkuk'], ['tenant-rekap', 'Rekap harian', 'grafik']],
  ADMIN: [['admin-dasbor', 'Dasbor kampus', 'beranda'], ['admin-tenant', 'Kelola tenant', 'toko'], ['admin-transaksi', 'Transaksi', 'transaksi']],
};

// Keranjang boleh berisi menu dari beberapa tenant; checkout sekali, lalu satu tiket per tenant.
const KERANJANG_KOSONG = { items: [] };
const inisial = (nama = '') => nama.split(' ').filter(Boolean).slice(0, 2).map((k) => k[0]).join('').toUpperCase();

// ── Tata letak tenant dan admin: sidebar gelap seperti layar 06–07 referensi ──
function TataPanel({ user, aktif, pergi, keluar, children }) {
  const [baru, setBaru] = useState(0);
  const [chatBaru, setChatBaru] = useState(0);
  const [toko, setToko] = useState(null);
  const [tenants, setTenants] = useState([]);

  const muat = () => {
    if (user.role === 'TENANT') {
      api.pesananTenant().then((p) => {
        setBaru(p.filter((o) => o.status === 'DIBAYAR').length);
        setChatBaru(p.reduce((n, o) => n + (o.pesan_belum_dibaca ?? 0), 0));
      }).catch(() => {});
      api.tenant(user.tenant_id).then(setToko).catch(() => {});
    } else {
      api.daftarTenant().then(setTenants).catch(() => {});
    }
  };
  usePolling(muat, 8000);

  const gantiToko = async () => {
    try { await api.ubahStatusToko(toko.id, !toko.status_buka); muat(); } catch { /* ditampilkan di halaman */ }
  };

  return (
    <div className="app">
      <aside className="side">
        <Gear ukuran={260} />
        <div className="row" style={{ gap: 10 }}>
          <button type="button" className="tanpa-gaya" onClick={() => pergi(halamanAwal(user).nama)} style={{ border: 0, background: 'none', padding: 0 }}>
            <Logo ukuran={40} gelap />
          </button>
          <Chip className="c-gelap" jenis="gr">{user.role === 'TENANT' ? 'Tenant' : 'Admin'}</Chip>
        </div>
        <div className="tbox">
          {user.role === 'TENANT' ? (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{toko?.nama ?? user.tenant_nama}</div>
              <div style={{ fontSize: 12, color: '#C9C6EA', marginTop: 2 }}>{toko ? `${toko.lokasi} · ${toko.jam_buka}–${toko.jam_tutup}` : '…'}</div>
              {toko && (
                <div className="row" style={{ justifyContent: 'space-between', marginTop: 12 }}>
                  <span className="row" style={{ gap: 7, fontSize: 13, fontWeight: 600, color: toko.status_buka ? '#7CF0B0' : '#FFB4AC' }}>
                    <span style={{ width: 8, height: 8, borderRadius: 8, background: 'currentColor' }} />{toko.status_buka ? 'Toko buka' : 'Toko tutup'}
                  </span>
                  <Toggle nyala={toko.status_buka} onUbah={gantiToko} label="Buka atau tutup toko" />
                </div>
              )}
            </>
          ) : (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Pengelola Kantin Pusat</div>
              <div style={{ fontSize: 12, color: '#C9C6EA', marginTop: 2 }}>{tenants.length} tenant · {tenants.filter((t) => t.status_buka).length} buka</div>
            </>
          )}
        </div>
        <nav className="nv" aria-label="Menu panel">
          {NAV_PANEL[user.role].map(([nama, label, ikon]) => (
            <button key={nama} type="button" className={aktif === nama ? 'on' : ''} onClick={() => pergi(nama)}>
              <Ikon nama={ikon} />{label}
              {nama === 'tenant-antrean' && baru > 0 && (
                <span className="chip" style={{ background: aktif === nama ? 'var(--ink)' : 'var(--lo)', color: aktif === nama ? 'var(--lo)' : 'var(--ink)' }} aria-label={`${baru} pesanan baru`}>{baru}</span>
              )}
              {nama === 'tenant-antrean' && chatBaru > 0 && (
                <span className="chip" style={{ background: 'var(--bad)', color: '#fff', marginLeft: baru > 0 ? 4 : 'auto' }} aria-label={`${chatBaru} chat baru`}><Ikon nama="chat" ukuran={12} />{chatBaru}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="side-bawah">
          <div className="row kampus-box" style={{ gap: 10, background: 'rgba(255,255,255,.07)', borderRadius: 14, padding: '10px 12px' }}>
            <LogoITS ukuran={30} />
            <span style={{ fontSize: 12, lineHeight: 1.35, color: '#C9C6EA' }}><b style={{ color: '#fff', display: 'block', fontSize: 13 }}>Kantin Pusat ITS</b>Institut Teknologi Sepuluh Nopember</span>
          </div>
          <div className="row" style={{ gap: 10, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,.12)' }}>
            <span className="avatar" style={{ width: 36, height: 36, fontSize: 13 }}>{inisial(user.nama)}</span>
            <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600 }}>
              {user.nama}<span style={{ display: 'block', fontSize: 12, fontWeight: 400, color: '#C9C6EA', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</span>
            </span>
            <button type="button" onClick={keluar} aria-label="Keluar" style={{ border: 0, background: 'none', color: '#fff', padding: 4 }}><Ikon nama="keluar" /></button>
          </div>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [siap, setSiap] = useState(() => !ambilToken()); // tanpa token: langsung tampil sebagai tamu
  const [hal, setHal] = useState({ nama: 'beranda' });
  const [setelahMasuk, setSetelahMasuk] = useState(null); // seperti after_login di acuan
  const [keranjang, setKeranjang] = useState(KERANJANG_KOSONG);

  // Saat halaman dibuka ulang: pulihkan login dari token yang tersimpan.
  useEffect(() => {
    if (!ambilToken()) return;
    api.saya()
      .then((u) => { setUser(u); setHal(halamanAwal(u)); })
      .catch(() => simpanToken(null))
      .finally(() => setSiap(true));
  }, []);

  const pergi = (nama, data = {}) => {
    setHal({ nama, ...data });
    window.scrollTo(0, 0);
  };

  // ── Keranjang multi-tenant ──
  const ubahJumlah = (tenant, menu, selisih, catatan) => {
    setKeranjang((k) => {
      const ada = k.items.find((i) => i.menu_id === menu.id);
      let items;
      if (ada) {
        items = k.items
          .map((i) => (i.menu_id === menu.id ? { ...i, jumlah: (Number(i.jumlah) || 0) + selisih, catatan: catatan ?? i.catatan } : i))
          .filter((i) => i.jumlah > 0);
      } else if (selisih > 0) {
        items = [...k.items, {
          menu_id: menu.id, tenant_id: tenant.id, tenant_nama: tenant.nama, nama: menu.nama, harga: menu.harga, foto: menu.foto,
          kategori: menu.kategori, waktu: menu.waktu_persiapan_menit, stok: menu.stok, jumlah: selisih, catatan: catatan ?? '',
        }];
      } else {
        items = k.items;
      }
      return { items };
    });
  };
  const ubahItem = (menuId, perubahan) => setKeranjang((k) => ({
    ...k, items: k.items.map((i) => (i.menu_id === menuId ? { ...i, ...perubahan } : i)),
  }));
  const hapusItem = (menuId) => setKeranjang((k) => ({ items: k.items.filter((i) => i.menu_id !== menuId) }));
  const kosongkanKeranjang = () => setKeranjang(KERANJANG_KOSONG);

  // Tamu menekan checkout: simpan tujuan, arahkan ke Masuk (need_login di acuan), lalu kembali ke keranjang.
  const mintaMasuk = (tujuan) => {
    setSetelahMasuk(tujuan);
    pergi('masuk');
  };

  // ── Login dan keluar ──
  const sesudahMasuk = ({ token, user: u }) => {
    simpanToken(token);
    setUser(u);
    if (u.role === 'MAHASISWA') {
      pergi(setelahMasuk?.nama ?? 'beranda', setelahMasuk ?? {});
    } else {
      kosongkanKeranjang();
      setHal(halamanAwal(u)); // tenant dan admin langsung berganti tampilan
    }
    setSetelahMasuk(null);
  };

  const keluar = async () => {
    try { await api.keluar(); } catch { /* sesi mungkin sudah habis */ }
    simpanToken(null);
    setUser(null);
    kosongkanKeranjang();
    pergi('beranda');
  };

  if (!siap) return <Memuat />;

  // Penjaga halaman: halaman yang tidak boleh dibuka role ini dialihkan.
  const role = user?.role ?? null;
  let aktif = hal;
  if (!(HAK_AKSES[hal.nama] ?? []).includes(role)) {
    aktif = role === null && HAK_AKSES[hal.nama]?.includes('MAHASISWA') ? { nama: 'masuk' } : halamanAwal(user);
  }
  const umum = { user, pergi };

  // ── Tenant dan admin ──
  if (role === 'TENANT' || role === 'ADMIN') {
    const isiPanel = {
      'tenant-antrean': <DasborTenant {...umum} />,
      'tenant-menu': <KelolaMenu {...umum} />,
      'tenant-rekap': <RekapTenant {...umum} />,
      'admin-dasbor': <DasborAdmin {...umum} />,
      'admin-tenant': <KelolaTenant {...umum} />,
      'admin-transaksi': <Transaksi {...umum} />,
    }[aktif.nama];
    return <TataPanel user={user} aktif={aktif.nama} pergi={pergi} keluar={keluar}>{isiPanel}</TataPanel>;
  }

  // ── Mahasiswa dan tamu ──
  const jumlahKeranjang = keranjang.items.reduce((s, i) => s + (Number(i.jumlah) || 0), 0);
  const propsKeranjang = { keranjang, onUbahJumlah: ubahJumlah, onUbahItem: ubahItem, onHapusItem: hapusItem, onKosongkan: kosongkanKeranjang, onMintaMasuk: mintaMasuk };

  let isi;
  switch (aktif.nama) {
    case 'masuk':
      isi = <Masuk dariCheckout={setelahMasuk?.nama === 'keranjang'} onBerhasil={sesudahMasuk} pergi={pergi} />;
      break;
    case 'tenants': isi = <DaftarTenant {...umum} awal={aktif} />; break;
    case 'menu': isi = <MenuTenant {...umum} {...propsKeranjang} tenantId={aktif.tenantId} />; break;
    case 'keranjang': isi = <Keranjang {...umum} {...propsKeranjang} />; break;
    case 'status': isi = <StatusPesanan {...umum} orderId={aktif.orderId} />; break;
    case 'bayar': isi = <Bayar {...umum} checkoutId={aktif.checkoutId} dilewati={aktif.dilewati} />; break;
    case 'pesanan-saya': isi = <PesananSaya {...umum} />; break;
    default: isi = <Beranda {...umum} />;
  }
  const navAktif = { menu: 'tenants', keranjang: 'tenants', status: 'pesanan-saya', bayar: 'pesanan-saya' }[aktif.nama] ?? aktif.nama;
  const tanpaNavBawah = ['masuk', 'menu', 'keranjang', 'status', 'bayar'].includes(aktif.nama);

  return (
    <div className="kerangka">
      {/* Bilah atas: hanya tampil di laptop */}
      <header className="topbar">
        <button type="button" onClick={() => pergi('beranda')} style={{ border: 0, background: 'none', padding: 0 }}><Logo ukuran={36} gelap /></button>
        <nav aria-label="Navigasi utama">
          {NAV_MHS.map(([nama, label, ikon]) => (
            <button key={nama} type="button" className={navAktif === nama ? 'on' : ''} onClick={() => pergi(nama)}>
              <Ikon nama={ikon} ukuran={18} />{label}
            </button>
          ))}
        </nav>
        <div className="kanan">
          <button type="button" className="cb gl" onClick={() => pergi('keranjang')} aria-label={`Keranjang, ${jumlahKeranjang} item`}>
            <Ikon nama="tas" />{jumlahKeranjang > 0 && <span className="titik">{jumlahKeranjang}</span>}
          </button>
          {user ? (
            <>
              <span className="avatar" title={user.nama}>{inisial(user.nama)}</span>
              <button type="button" className="btn-o btn-kecil" onClick={keluar}><Ikon nama="keluar" ukuran={16} />Keluar</button>
            </>
          ) : (
            aktif.nama !== 'masuk' && <button type="button" className="btn-y btn-kecil" onClick={() => { setSetelahMasuk(null); pergi('masuk'); }}>Masuk</button>
          )}
        </div>
      </header>

      <main className={aktif.nama === 'masuk' ? '' : 'konten'}>{isi}</main>

      {/* Navigasi bawah: hanya tampil di HP */}
      {!tanpaNavBawah && (
        <nav className="bnav" aria-label="Navigasi utama">
          {NAV_MHS.map(([nama, label, ikon]) => (
            <button key={nama} type="button" className={navAktif === nama ? 'on' : ''} onClick={() => pergi(nama)}>
              <Ikon nama={ikon} />{label}
            </button>
          ))}
          <button type="button" onClick={() => (user ? keluar() : pergi('masuk'))}>
            <Ikon nama={user ? 'keluar' : 'akun'} />{user ? 'Keluar' : 'Akun'}
          </button>
        </nav>
      )}
    </div>
  );
}
