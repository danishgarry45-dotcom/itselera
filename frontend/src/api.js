// api.js
// Semua pemanggilan fetch ke backend Express ada di sini.

export const API = 'http://127.0.0.1:3000';
const KUNCI_TOKEN = 'itselera_token';

export const ambilToken = () => {
  try { return localStorage.getItem(KUNCI_TOKEN); } catch { return null; }
};
export const simpanToken = (token) => {
  try {
    if (token) localStorage.setItem(KUNCI_TOKEN, token);
    else localStorage.removeItem(KUNCI_TOKEN);
  } catch { /* localStorage tidak tersedia */ }
};

// Memanggil backend. Bila status bukan 2xx, melempar Error berisi pesan dari backend
// (field "pesan" di JSON) supaya bisa ditampilkan di antarmuka.
export async function panggil(method, path, body) {
  const token = ambilToken();
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw Object.assign(new Error('Backend tidak bisa dihubungi. Pastikan server berjalan di port 3000.'), { status: 0 });
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw Object.assign(new Error(data?.pesan || `Permintaan gagal (status ${res.status}).`), { status: res.status });
  }
  return data;
}

export const api = {
  // login
  login: (email, password) => panggil('POST', '/api/auth/login', { email, password }),
  daftar: (data) => panggil('POST', '/api/auth/register', data),
  saya: () => panggil('GET', '/api/auth/me'),
  keluar: () => panggil('POST', '/api/auth/logout'),

  // tenant dan menu (terbuka untuk tamu)
  daftarTenant: () => panggil('GET', '/api/tenants'),
  tenant: (id) => panggil('GET', `/api/tenants/${id}`),
  menuTenant: (id) => panggil('GET', `/api/tenants/${id}/menus`),

  // CRUD menu
  semuaMenu: () => panggil('GET', '/api/menus'),
  unggahFoto: (dataUrl) => panggil('POST', '/api/upload', { dataUrl }),
  tambahMenu: (data) => panggil('POST', '/api/menus', data),
  ubahMenu: (id, data) => panggil('PUT', `/api/menus/${id}`, data),
  hapusMenu: (id) => panggil('DELETE', `/api/menus/${id}`),

  // pesanan
  buatPesanan: (data) => panggil('POST', '/api/orders', data),
  pesananSaya: () => panggil('GET', '/api/orders/saya'),
  pesanan: (id) => panggil('GET', `/api/orders/${id}`),
  bayar: (id, hasil) => panggil('POST', `/api/orders/${id}/pay`, hasil ? { hasil } : {}),
  ubahStatus: (id, status, verifikasi) => panggil('PATCH', `/api/orders/${id}/status`, { status, verifikasi }),
  checkout: (items) => panggil('POST', '/api/checkouts', { items }),
  checkoutDetail: (id) => panggil('GET', `/api/checkouts/${id}`),
  bayarCheckout: (id, hasil) => panggil('POST', `/api/checkouts/${id}/pay`, hasil ? { hasil } : {}),
  batalCheckout: (id) => panggil('POST', `/api/checkouts/${id}/cancel`),
  chat: (id) => panggil('GET', `/api/orders/${id}/messages`),
  kirimChat: (id, isi) => panggil('POST', `/api/orders/${id}/messages`, { isi }),
  ulas: (id, bintang, komentar) => panggil('POST', `/api/orders/${id}/review`, { bintang, komentar }),
  ulasanTenant: (id) => panggil('GET', `/api/tenants/${id}/reviews`),

  // tenant
  pesananTenant: () => panggil('GET', '/api/tenant/orders'),
  rekapTenant: () => panggil('GET', '/api/tenant/rekap'),
  ubahStatusToko: (id, buka) => panggil('PATCH', `/api/tenants/${id}/status`, { status_buka: buka }),

  // admin
  ringkasanAdmin: () => panggil('GET', '/api/admin/ringkasan'),
  transaksiAdmin: () => panggil('GET', '/api/admin/orders'),
  tambahTenant: (data) => panggil('POST', '/api/tenants', data),
  ubahTenant: (id, data) => panggil('PUT', `/api/tenants/${id}`, data),
  hapusTenant: (id) => panggil('DELETE', `/api/tenants/${id}`),
};

// Foto unggahan disimpan backend sebagai "/uploads/..."; alamat http(s) dipakai apa adanya.
export const alamatFoto = (foto) => (!foto ? null : foto.startsWith('/uploads/') ? API + foto : foto);

export const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');

// Waktu dari SQLite berformat "YYYY-MM-DD HH:MM:SS" (waktu lokal).
export const keTanggal = (s) => (s ? new Date(String(s).replace(' ', 'T')) : null);
export const jam = (s) => (s ? String(s).slice(11, 16) : '');

// Rating "4,5" (format Indonesia) atau null bila belum ada ulasan.
export const angkaRating = (r) => (r == null ? null : Number(r).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
