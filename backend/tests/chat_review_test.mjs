// Uji chat pesanan dan ulasan bintang ITSelera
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
function benar(nama, kondisi) { if (!kondisi) gagal++; console.log(`${kondisi ? 'OK  ' : 'FAIL'} ${nama}`); }
const login = async (email, pw) => (await req('POST', '/api/auth/login', { email, password: pw })).d.token;

const mhs = await login('budi@student.its.ac.id', 'mhs123');
const t1 = await login('tenant1@itselera.id', 'tenant123');
const t2 = await login('tenant2@itselera.id', 'tenant123');
const adm = await login('admin@itselera.id', 'admin123');
// mahasiswa lain
let mhs2 = await login('sari@student.its.ac.id', 'mhs1234');
if (!mhs2) mhs2 = (await req('POST', '/api/auth/register', { nama: 'Sari Dewi', nrp: '5056241077', email: 'sari@student.its.ac.id', password: 'mhs1234', konfirmasi: 'mhs1234' })).d.token;

const menus = (await req('GET', '/api/tenants/1/menus')).d.filter((m) => m.tersedia && m.stok > 1);
const o = cek('buat pesanan', await req('POST', '/api/orders', { tenant_id: 1, items: [{ menu_id: menus[0].id, jumlah: 1 }] }, mhs), 201).d;

// CHAT
cek('chat sebelum bayar ditolak', await req('POST', `/api/orders/${o.id}/messages`, { isi: 'halo' }, mhs), 400);
await req('POST', `/api/orders/${o.id}/pay`, {}, mhs);
cek('chat tanpa login', await req('POST', `/api/orders/${o.id}/messages`, { isi: 'halo' }), 401);
cek('chat kosong', await req('POST', `/api/orders/${o.id}/messages`, { isi: '   ' }, mhs), 400);
cek('chat terlalu panjang', await req('POST', `/api/orders/${o.id}/messages`, { isi: 'x'.repeat(301) }, mhs), 400);
cek('mahasiswa kirim', await req('POST', `/api/orders/${o.id}/messages`, { isi: 'Sambalnya dipisah ya' }, mhs), 201);
cek('tenant lain tidak bisa', await req('POST', `/api/orders/${o.id}/messages`, { isi: 'x' }, t2), 403);
cek('mahasiswa lain tidak bisa baca', await req('GET', `/api/orders/${o.id}/messages`, undefined, mhs2), 403);
cek('admin tidak bisa kirim', await req('POST', `/api/orders/${o.id}/messages`, { isi: 'x' }, adm), 403);
let d = cek('detail di sisi tenant', await req('GET', `/api/orders/${o.id}`, undefined, t1), 200).d;
benar(`tenant lihat 1 belum dibaca (${d.pesan_belum_dibaca})`, d.pesan_belum_dibaca === 1);
const c = cek('tenant buka chat', await req('GET', `/api/orders/${o.id}/messages`, undefined, t1), 200).d;
benar('boleh_kirim true', c.boleh_kirim === true);
d = (await req('GET', `/api/orders/${o.id}`, undefined, t1)).d;
benar('setelah dibuka jadi 0', d.pesan_belum_dibaca === 0);
cek('tenant balas', await req('POST', `/api/orders/${o.id}/messages`, { isi: 'Siap, sambal dipisah.' }, t1), 201);
d = (await req('GET', `/api/orders/${o.id}`, undefined, mhs)).d;
benar('mahasiswa lihat 1 belum dibaca', d.pesan_belum_dibaca === 1);
const cm = (await req('GET', `/api/orders/${o.id}/messages`, undefined, mhs)).d;
benar('pesan mahasiswa sudah dibaca tenant', cm.pesan[0].dibaca === true && cm.pesan[0].milik_saya === true);
benar('admin bisa membaca', (await req('GET', `/api/orders/${o.id}/messages`, undefined, adm)).s === 200);

// ULASAN
cek('ulasan sebelum selesai', await req('POST', `/api/orders/${o.id}/review`, { bintang: 5 }, mhs), 400);
for (const st of ['DITERIMA', 'DIPROSES', 'SIAP']) await req('PATCH', `/api/orders/${o.id}/status`, { status: st }, t1);
await req('PATCH', `/api/orders/${o.id}/status`, { status: 'SELESAI', verifikasi: o.nomor_antrean }, t1);
cek('chat setelah selesai ditutup', await req('POST', `/api/orders/${o.id}/messages`, { isi: 'makasih' }, mhs), 400);
cek('riwayat chat tetap bisa dibaca', await req('GET', `/api/orders/${o.id}/messages`, undefined, mhs), 200);
cek('ulasan oleh mahasiswa lain', await req('POST', `/api/orders/${o.id}/review`, { bintang: 5 }, mhs2), 403);
cek('ulasan oleh tenant', await req('POST', `/api/orders/${o.id}/review`, { bintang: 5 }, t1), 403);
cek('bintang 0', await req('POST', `/api/orders/${o.id}/review`, { bintang: 0 }, mhs), 400);
cek('bintang 6', await req('POST', `/api/orders/${o.id}/review`, { bintang: 6 }, mhs), 400);
cek('bintang 4.5', await req('POST', `/api/orders/${o.id}/review`, { bintang: 4.5 }, mhs), 400);
cek('komentar > 200', await req('POST', `/api/orders/${o.id}/review`, { bintang: 4, komentar: 'x'.repeat(201) }, mhs), 400);
const rv = cek('ulasan valid', await req('POST', `/api/orders/${o.id}/review`, { bintang: 4, komentar: 'Enak, sambalnya mantap' }, mhs), 201);
benar('detail memuat ulasan', rv.d.ulasan?.bintang === 4);
cek('ulasan kedua ditolak', await req('POST', `/api/orders/${o.id}/review`, { bintang: 5 }, mhs), 409);
const ul = cek('daftar ulasan tenant', await req('GET', '/api/tenants/1/reviews'), 200).d;
console.log('   rating', ul.rating, 'jumlah', ul.jumlah, 'pengulas', ul.ulasan[0]?.pengulas);
benar('nama pengulas disingkat', ul.ulasan[0]?.pengulas === 'Budi S.');
const t = (await req('GET', '/api/tenants')).d.find((x) => x.id === 1);
benar(`rating ada di daftar tenant (${t.rating}, ${t.jumlah_ulasan})`, t.rating !== null && t.jumlah_ulasan >= 1);
const rk = (await req('GET', '/api/tenant/rekap', undefined, t1)).d;
benar(`rating ada di rekap tenant (${rk.rating})`, rk.rating !== null);
cek('ulasan tenant 404', await req('GET', '/api/tenants/999/reviews'), 404);

console.log(`\nJumlah gagal: ${gagal}`);
