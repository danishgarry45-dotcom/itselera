// Uji API ITSelera dari awal sampai akhir (butuh backend jalan dengan basis data baru)
const B = 'http://127.0.0.1:3000';
let gagal = 0;
async function req(method, path, body, token) {
  const r = await fetch(B + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let data; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { s: r.status, d: data };
}
function cek(nama, r, harap) {
  const ok = r.s === harap;
  if (!ok) gagal++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} [${r.s}] ${nama}${r.d?.pesan ? ' -> ' + r.d.pesan : ''}`);
  return r;
}

const login = async (email, pw) => (await req('POST', '/api/auth/login', { email, password: pw })).d.token;

// AUTH
cek('login password salah', await req('POST', '/api/auth/login', { email: 'budi@student.its.ac.id', password: 'x' }), 401);
cek('login kosong', await req('POST', '/api/auth/login', {}), 400);
const mhs = await login('budi@student.its.ac.id', 'mhs123');
const mhsNrp = await login('5056241099', 'mhs123');
console.log('login via NIM token ada:', Boolean(mhsNrp));
const t1 = await login('tenant1@itselera.id', 'tenant123');
const t2 = await login('tenant2@itselera.id', 'tenant123');
const adm = await login('admin@itselera.id', 'admin123');
cek('me tanpa token', await req('GET', '/api/auth/me'), 401);
const me = cek('me tenant', await req('GET', '/api/auth/me', undefined, t1), 200);
console.log('   tenant_id', me.d.tenant_id, me.d.role);
cek('register NIM salah', await req('POST', '/api/auth/register', { nama: 'A', nrp: '123', email: 'a@b.co', password: '123456' }), 400);
cek('register pw pendek', await req('POST', '/api/auth/register', { nama: 'A', nrp: '5056241000', email: 'a@b.co', password: '123' }), 400);
cek('register konfirmasi beda', await req('POST', '/api/auth/register', { nama: 'A', nrp: '5056241000', email: 'a@b.co', password: '123456', konfirmasi: 'x' }), 400);
const reg = cek('register ok + role dipaksa', await req('POST', '/api/auth/register', { nama: 'Ani', nrp: '5056241000', email: 'ani@student.its.ac.id', password: '123456', role: 'ADMIN' }), 201);
console.log('   role baru:', reg.d.user?.role);
cek('register email dobel', await req('POST', '/api/auth/register', { nama: 'Ani', nrp: '5056241001', email: 'ani@student.its.ac.id', password: '123456' }), 409);

// MENU CRUD
cek('GET menus publik', await req('GET', '/api/menus'), 200);
cek('POST menu tanpa login', await req('POST', '/api/menus', { nama: 'X', harga: 1000, stok: 1 }), 401);
cek('POST menu oleh mahasiswa', await req('POST', '/api/menus', { nama: 'X', harga: 1000, stok: 1 }, mhs), 403);
cek('POST menu nama kosong', await req('POST', '/api/menus', { nama: '', harga: 1000, stok: 1 }, t1), 400);
cek('POST menu harga 0', await req('POST', '/api/menus', { nama: 'X', harga: 0, stok: 1 }, t1), 400);
cek('POST menu stok -1', await req('POST', '/api/menus', { nama: 'X', harga: 1000, stok: -1 }, t1), 400);
cek('POST menu admin tenant_id 99', await req('POST', '/api/menus', { tenant_id: 99, nama: 'X', harga: 1000, stok: 1 }, adm), 400);
const baru = cek('POST menu ok', await req('POST', '/api/menus', { nama: 'Tahu Tek', harga: 13000, stok: 5, waktu_persiapan_menit: 4 }, t1), 201);
cek('PUT menu ok', await req('PUT', `/api/menus/${baru.d.id}`, { nama: 'Tahu Tek Spesial', harga: 14000, stok: 6, waktu_persiapan_menit: 4, tersedia: true }, t1), 200);
cek('PUT menu tenant lain', await req('PUT', `/api/menus/${baru.d.id}`, { nama: 'Z', harga: 1, stok: 1 }, t2), 403);
cek('PUT menu 404', await req('PUT', '/api/menus/9999', { nama: 'Z', harga: 1, stok: 1 }, t1), 404);
cek('DELETE menu ok', await req('DELETE', `/api/menus/${baru.d.id}`, undefined, t1), 204);
cek('DELETE menu 404', await req('DELETE', `/api/menus/${baru.d.id}`, undefined, t1), 404);

// PESANAN: aturan
cek('pesan tanpa login', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 1, jumlah: 1 }] }), 401);
cek('pesan oleh tenant', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 1, jumlah: 1 }] }, t1), 403);
cek('aturan1 stok 0 (Nasi Pecel id 3)', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 3, jumlah: 1 }] }, mhs), 400);
cek('aturan1 melebihi stok', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 4, jumlah: 10 }, ] }, mhs), 201)
  .d && null;
// stok rawon 10 -> sekarang 0 (direservasi). Batalkan untuk kembalikan
const sayaAwal = (await req('GET', '/api/orders/saya', undefined, mhs)).d;
cek('batal pesanan rawon', await req('PATCH', `/api/orders/${sayaAwal[0].id}/status`, { status: 'DIBATALKAN' }, mhs), 200);
const rawon = (await req('GET', '/api/menus/4')).d;
console.log('   stok rawon kembali:', rawon.stok);
cek('aturan1 jumlah > stok', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 4, jumlah: 11 }] }, mhs), 400);
cek('aturan2 tenant tutup', await req('POST', '/api/orders', { tenant_id: 4, items: [{ menu_id: 13, jumlah: 1 }] }, mhs), 400);
cek('aturan3 beda tenant', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 1, jumlah: 1 }, { menu_id: 5, jumlah: 1 }] }, mhs), 400);
cek('aturan4 jumlah 0', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 1, jumlah: 0 }] }, mhs), 400);
cek('aturan4 jumlah 11', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 1, jumlah: 11 }] }, mhs), 400);
cek('keranjang kosong', await req('POST', '/api/orders', { tenant_id: 1, items: [] }, mhs), 400);
cek('tenant 404', await req('POST', '/api/orders', { tenant_id: 'abc', items: [] }, mhs), 404);

const o1 = cek('buat pesanan A', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 1, jumlah: 2, catatan: 'pedas' }, { menu_id: 2, jumlah: 1 }] }, mhs), 201).d;
console.log('   no antrean', o1.nomor_antrean, 'total', o1.total_harga, 'status', o1.status);
cek('aturan6 tenant belum lihat (ubah status sebelum bayar)', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'DITERIMA' }, t1), 400);
let tl = (await req('GET', '/api/tenant/orders', undefined, t1)).d;
console.log('   dasbor tenant memuat pesanan belum bayar?', tl.some((x) => x.id === o1.id));
cek('bayar pesanan orang lain', await req('POST', `/api/orders/${o1.id}/pay`, {}, mhsNrp === mhs ? null : (await login('ani@student.its.ac.id', '123456'))), 403);
cek('lihat pesanan orang lain (aturan 15)', await req('GET', `/api/orders/${o1.id}`, undefined, await login('ani@student.its.ac.id', '123456')), 403);
cek('lihat pesanan oleh tenant lain', await req('GET', `/api/orders/${o1.id}`, undefined, t2), 403);
cek('bayar A', await req('POST', `/api/orders/${o1.id}/pay`, {}, mhs), 200);
cek('bayar A lagi', await req('POST', `/api/orders/${o1.id}/pay`, {}, mhs), 400);
tl = (await req('GET', '/api/tenant/orders', undefined, t1)).d;
console.log('   dasbor tenant memuat pesanan dibayar?', tl.some((x) => x.id === o1.id));

const o2 = (await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 2, jumlah: 3 }] }, mhs)).d;
await req('POST', `/api/orders/${o2.id}/pay`, {}, mhs);
cek('aturan7 lompat DIBAYAR->SIAP', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'SIAP' }, t1), 400);
cek('tenant lain ubah status', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'DITERIMA' }, t2), 403);
cek('terima A', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'DITERIMA' }, t1), 200);
cek('terima B', await req('PATCH', `/api/orders/${o2.id}/status`, { status: 'DITERIMA' }, t1), 200);
let dA = (await req('GET', `/api/orders/${o1.id}`, undefined, mhs)).d;
let dB = (await req('GET', `/api/orders/${o2.id}`, undefined, mhs)).d;
console.log('   estimasi A', dA.estimasi_menit, 'B', dB.estimasi_menit, 'B di depan', dB.pesanan_di_depan);
cek('proses A', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'DIPROSES' }, t1), 200);
cek('aturan8 batal setelah diproses', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'DIBATALKAN' }, mhs), 400);
cek('mahasiswa ubah ke SIAP', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'SIAP' }, mhs), 403);
cek('siap A', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'SIAP' }, t1), 200);
cek('selesai A verifikasi salah', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'SELESAI', verifikasi: 999 }, t1), 400);
cek('selesai A', await req('PATCH', `/api/orders/${o1.id}/status`, { status: 'SELESAI', verifikasi: o1.nomor_antrean }, t1), 200);
dB = (await req('GET', `/api/orders/${o2.id}`, undefined, mhs)).d;
console.log('   estimasi B setelah A selesai', dB.estimasi_menit);

// tolak -> refund
const o3 = (await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 1, jumlah: 1 }] }, mhs)).d;
await req('POST', `/api/orders/${o3.id}/pay`, {}, mhs);
const tolak = cek('aturan10 tolak', await req('PATCH', `/api/orders/${o3.id}/status`, { status: 'DITOLAK' }, t1), 200);
console.log('   status bayar', tolak.d.status_bayar);
// bayar gagal
const o4 = (await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 1, jumlah: 1 }] }, mhs)).d;
cek('bayar gagal', await req('POST', `/api/orders/${o4.id}/pay`, { hasil: 'GAGAL' }, mhs), 400);
const d4 = (await req('GET', `/api/orders/${o4.id}`, undefined, mhs)).d;
console.log('   setelah gagal:', d4.status, d4.status_bayar);

// aturan 12: hapus menu dipakai
cek('aturan12 hapus menu yg dipakai pesanan aktif (menu 2, pesanan B)', await req('DELETE', '/api/menus/2', undefined, t1), 409);
cek('aturan12 hapus menu riwayat (menu 1)', await req('DELETE', '/api/menus/1', undefined, t1), 409);
cek('nonaktifkan menu 1', await req('PUT', '/api/menus/1', { nama: 'Nasi Goreng', harga: 16000, stok: 5, waktu_persiapan_menit: 6, tersedia: false }, t1), 200);
cek('pesan menu nonaktif', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 1, jumlah: 1 }] }, mhs), 400);
dA = (await req('GET', `/api/orders/${o1.id}`, undefined, mhs)).d;
console.log('   aturan11 harga snapshot item A:', dA.items[0].harga_satuan, '(menu sekarang 16000)');
await req('PUT', '/api/menus/1', { nama: 'Nasi Goreng', harga: 15000, stok: 20, waktu_persiapan_menit: 6, tersedia: true }, t1);

// tenant toggle
cek('tenant tutup toko sendiri', await req('PATCH', '/api/tenants/1/status', { status_buka: false }, t1), 200);
cek('pesan saat tutup', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: 2, jumlah: 1 }] }, mhs), 400);
cek('tenant buka toko sendiri', await req('PATCH', '/api/tenants/1/status', { status_buka: true }, t1), 200);
cek('tenant ubah toko lain', await req('PATCH', '/api/tenants/2/status', { status_buka: false }, t1), 403);

// admin
cek('admin ringkasan', await req('GET', '/api/admin/ringkasan', undefined, adm), 200);
cek('admin orders oleh mahasiswa', await req('GET', '/api/admin/orders', undefined, mhs), 403);
const tb = cek('admin tambah tenant', await req('POST', '/api/tenants', { nama: 'Warung Uji', lokasi: 'lapak 9', jam_buka: '08:00', jam_tutup: '15:00', kapasitas_paralel: 2, email: 'uji@itselera.id', password: 'uji123' }, adm), 201);
cek('admin tambah tenant jam salah', await req('POST', '/api/tenants', { nama: 'W', jam_buka: '25:00', email: 'w@k.id', password: '123456' }, adm), 400);
cek('admin ubah tenant', await req('PUT', `/api/tenants/${tb.d.id}`, { nama: 'Warung Uji 2', kapasitas_paralel: 3 }, adm), 200);
cek('tenant hapus tenant (bukan admin)', await req('DELETE', `/api/tenants/${tb.d.id}`, undefined, t1), 403);
cek('admin hapus tenant punya pesanan', await req('DELETE', '/api/tenants/1', undefined, adm), 409);
cek('admin hapus tenant baru', await req('DELETE', `/api/tenants/${tb.d.id}`, undefined, adm), 204);
cek('JSON rusak', await (async () => { const r = await fetch(B + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{x' }); return { s: r.status, d: await r.json() }; })(), 400);
cek('logout', await req('POST', '/api/auth/logout', undefined, mhsNrp), 204);
cek('me setelah logout', await req('GET', '/api/auth/me', undefined, mhsNrp), 401);
console.log('\nJumlah gagal:', gagal);
