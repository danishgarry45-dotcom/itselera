// Uji checkout multi-tenant ITSelera
const B = 'http://127.0.0.1:3000';
let gagal = 0;
async function req(method, path, body, token) {
  const r = await fetch(B + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); let d; try { d = t ? JSON.parse(t) : null; } catch { d = t; }
  return { s: r.status, d };
}
const cek = (n, r, h) => { const ok = r.s === h; if (!ok) gagal++; console.log(`${ok ? 'OK  ' : 'FAIL'} [${r.s}] ${n}${r.d?.pesan ? ' -> ' + r.d.pesan : ''}`); return r; };
const benar = (n, k) => { if (!k) gagal++; console.log(`${k ? 'OK  ' : 'FAIL'} ${n}`); };
const login = async (e, p) => (await req('POST', '/api/auth/login', { email: e, password: p })).d.token;
const mhs = await login('budi@student.its.ac.id', 'mhs123');
const t1 = await login('tenant1@itselera.id', 'tenant123');
const t3 = await login('tenant3@itselera.id', 'tenant123');
const adm = await login('admin@itselera.id', 'admin123');
const menu = async (t) => (await req('GET', `/api/tenants/${t}/menus`)).d;
const m1 = await menu(1), m3 = await menu(3), m4 = await menu(4);
const soto = m1.find((m) => m.nama === 'Soto Ayam'), pecel = m1.find((m) => m.nama === 'Nasi Pecel');
const esteh = m3.find((m) => m.nama === 'Es Teh'), geprek = m4[0];
const stokAwal = { soto: soto.stok, esteh: esteh.stok };
const layananAwal = (await req('GET', '/api/admin/ringkasan', undefined, adm)).d.hari_ini.pendapatan_layanan;

cek('checkout kosong', await req('POST', '/api/checkouts', { items: [] }, mhs), 400);
cek('checkout tanpa login', await req('POST', '/api/checkouts', { items: [{ menu_id: soto.id, jumlah: 1 }] }), 401);
cek('tenant tidak boleh checkout', await req('POST', '/api/checkouts', { items: [{ menu_id: soto.id, jumlah: 1 }] }, t1), 403);
cek('jumlah 11 tetap ditolak', await req('POST', '/api/checkouts', { items: [{ menu_id: soto.id, jumlah: 11 }] }, mhs), 400);
cek('semua bermasalah -> 400', await req('POST', '/api/checkouts', { items: [{ menu_id: pecel.id, jumlah: 1 }, { menu_id: geprek.id, jumlah: 1 }] }, mhs), 400);

// Dua tenant + satu menu stok habis + satu menu tenant tutup -> dilewati
const c = cek('checkout 2 tenant', await req('POST', '/api/checkouts', { items: [
  { menu_id: soto.id, jumlah: 2, catatan: 'kuah dipisah' }, { menu_id: esteh.id, jumlah: 1 },
  { menu_id: pecel.id, jumlah: 1 }, { menu_id: geprek.id, jumlah: 1 },
] }, mhs), 201).d;
benar(`2 tiket dibuat (${c.pesanan.length})`, c.pesanan.length === 2);
benar(`2 menu dilewati (${c.dilewati.map((d) => d.nama + ': ' + d.alasan).join('; ')})`, c.dilewati.length === 2);
benar(`total = subtotal + Rp500 (${c.total_bayar})`, c.total_bayar === soto.harga * 2 + esteh.harga + 500 && c.biaya_layanan === 500);
benar('tiap tiket punya nomor antrean sendiri', c.pesanan.every((o) => o.nomor_antrean > 0) && c.pesanan[0].tenant_id !== c.pesanan[1].tenant_id);
benar('total tiket = bagian tenant saja', c.pesanan.find((o) => o.tenant_id === 1).total_harga === soto.harga * 2);
benar('stok soto direservasi', (await menu(1)).find((m) => m.id === soto.id).stok === stokAwal.soto - 2);
const k1 = (await req('GET', '/api/tenant/orders', undefined, t1)).d;
benar('tiket belum bayar tidak tampil di tenant', !k1.some((o) => o.checkout_id === c.id));
const mhs2 = (await req('POST', '/api/auth/register', { nama: 'Uji Lain', nrp: '5056249999', email: 'ujilain@student.its.ac.id', password: 'mhs1234', konfirmasi: 'mhs1234' })).d?.token ?? await login('ujilain@student.its.ac.id', 'mhs1234');
cek('checkout orang lain 403', await req('GET', `/api/checkouts/${c.id}`, undefined, mhs2), 403);
cek('bayar checkout orang lain 403', await req('POST', `/api/checkouts/${c.id}/pay`, {}, mhs2), 403);
cek('admin boleh lihat checkout', await req('GET', `/api/checkouts/${c.id}`, undefined, adm), 200);

const lunas = cek('bayar sekali', await req('POST', `/api/checkouts/${c.id}/pay`, {}, mhs), 200).d;
benar('semua tiket DIBAYAR', lunas.pesanan.every((o) => o.status === 'DIBAYAR' && o.status_bayar === 'LUNAS'));
cek('bayar dua kali ditolak', await req('POST', `/api/checkouts/${c.id}/pay`, {}, mhs), 400);
cek('batal checkout setelah bayar ditolak', await req('POST', `/api/checkouts/${c.id}/cancel`, {}, mhs), 400);
const k1b = (await req('GET', '/api/tenant/orders', undefined, t1)).d;
const k3b = (await req('GET', '/api/tenant/orders', undefined, t3)).d;
const tiket1 = k1b.find((o) => o.checkout_id === c.id), tiket3 = k3b.find((o) => o.checkout_id === c.id);
benar('tenant 1 hanya lihat tiketnya', tiket1 && tiket1.items.length === 1 && tiket1.items[0].menu_id === soto.id);
benar('tenant 3 hanya lihat tiketnya', tiket3 && tiket3.items[0].menu_id === esteh.id);
cek('tenant 1 tidak bisa ubah tiket tenant 3', await req('PATCH', `/api/orders/${tiket3.id}/status`, { status: 'DITERIMA' }, t1), 403);

// Tenant 1 terima, tenant 3 tolak -> refund sebagian + Rp500
cek('tenant 1 terima', await req('PATCH', `/api/orders/${tiket1.id}/status`, { status: 'DITERIMA' }, t1), 200);
cek('tenant 3 tolak', await req('PATCH', `/api/orders/${tiket3.id}/status`, { status: 'DITOLAK' }, t3), 200);
const sesudah = (await req('GET', `/api/checkouts/${c.id}`, undefined, mhs)).d;
benar(`dana dikembalikan = es teh + Rp500 (${sesudah.dana_dikembalikan})`, sesudah.dana_dikembalikan === esteh.harga + 500 && sesudah.layanan_direfund);
benar('tiket tenant 1 tetap jalan', sesudah.pesanan.find((o) => o.id === tiket1.id).status === 'DITERIMA');
benar('stok es teh kembali', (await menu(3)).find((m) => m.id === esteh.id).stok === stokAwal.esteh);
const layananSesudah = (await req('GET', '/api/admin/ringkasan', undefined, adm)).d.hari_ini.pendapatan_layanan;
benar(`Rp500 checkout ini tidak dihitung pendapatan layanan (${layananAwal} -> ${layananSesudah})`, layananSesudah === layananAwal);
const rk3 = (await req('GET', '/api/tenant/rekap', undefined, t3)).d;
benar('pendapatan tenant tanpa biaya layanan', rk3.pendapatan % 500 === 0);
// tiket kedua batal tidak mengembalikan Rp500 lagi
cek('mahasiswa batalkan tiket 1 (sebelum diproses)', await req('PATCH', `/api/orders/${tiket1.id}/status`, { status: 'DIBATALKAN' }, mhs), 200);
const akhir = (await req('GET', `/api/checkouts/${c.id}`, undefined, mhs)).d;
benar(`Rp500 hanya sekali (${akhir.dana_dikembalikan})`, akhir.dana_dikembalikan === akhir.subtotal + 500);

// Checkout lain: bayar gagal dan batal sebelum bayar
const c2 = cek('checkout kedua', await req('POST', '/api/checkouts', { items: [{ menu_id: soto.id, jumlah: 1 }, { menu_id: esteh.id, jumlah: 1 }] }, mhs), 201).d;
cek('bayar gagal', await req('POST', `/api/checkouts/${c2.id}/pay`, { hasil: 'GAGAL' }, mhs), 400);
benar('semua tiket batal', (await req('GET', `/api/checkouts/${c2.id}`, undefined, mhs)).d.pesanan.every((o) => o.status === 'DIBATALKAN'));
const c3 = cek('checkout ketiga', await req('POST', '/api/checkouts', { items: [{ menu_id: soto.id, jumlah: 1 }, { menu_id: esteh.id, jumlah: 1 }] }, mhs), 201).d;
cek('batal satu tiket sebelum bayar', await req('PATCH', `/api/orders/${c3.pesanan[1].id}/status`, { status: 'DIBATALKAN' }, mhs), 200);
const c3b = (await req('GET', `/api/checkouts/${c3.id}`, undefined, mhs)).d;
benar(`tagihan berkurang (${c3b.total_bayar})`, c3b.total_bayar === soto.harga + 500);
cek('batal checkout sebelum bayar', await req('POST', `/api/checkouts/${c3.id}/cancel`, {}, mhs), 200);
benar('stok soto kembali seperti awal', (await menu(1)).find((m) => m.id === soto.id).stok === stokAwal.soto);
console.log(`\nJumlah gagal: ${gagal}`);
