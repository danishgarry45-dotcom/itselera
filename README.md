# ITSelera

ITSelera adalah aplikasi pemesanan makanan dan minuman berbasis web yang dikembangkan untuk Kantin Pusat Institut Teknologi Sepuluh Nopember (ITS). Aplikasi ini bertujuan untuk mengurangi antrean fisik di kantin dengan memungkinkan mahasiswa melakukan pemesanan dari berbagai tenant dalam satu kali checkout, melakukan pembayaran, serta memantau status dan estimasi waktu pesanan sebelum datang ke kantin.

Proyek ini dikembangkan sebagai Proyek Akhir Pemrograman Web dan Mobile (DG234507) oleh Kelompok 1 dengan menggunakan React dan Vite sebagai frontend, Node.js dan Express.js sebagai backend, serta SQLite sebagai basis data. Aplikasi menerapkan REST API, Role-Based Access Control (RBAC), basis data relasional, dan responsive web design.

## Fitur Utama

- **Menu Mahasiswa (Role Mahasiswa):** Katalog tenant dan menu makanan, pencarian dan filter menu, keranjang multi-tenant, checkout dalam satu kali pembayaran, simulasi pembayaran QRIS, nomor antrean, estimasi waktu pesanan, pelacakan status pesanan, riwayat transaksi, chat dengan tenant, serta pemberian rating dan ulasan.
- **Menu Tenant (Role Tenant):** Dashboard pengelolaan antrean, manajemen menu dan stok (CRUD), unggah foto produk, pengaturan status buka/tutup tenant, pembaruan status pesanan, verifikasi nomor antrean saat pengambilan, chat dengan mahasiswa, serta rekap penjualan.
- **Menu Admin (Role Admin):** Dashboard monitoring aktivitas kantin, pengelolaan data dan akun tenant, pemantauan transaksi, omzet, pendapatan biaya layanan, serta rating masing-masing tenant.

## Running Program

Pastikan Node.js versi 22.13 atau lebih baru sudah terinstal pada perangkat.

1. Download atau clone repository ITSelera.
2. Buka folder ITSelera menggunakan Visual Studio Code.
3. Buka dua terminal untuk menjalankan backend dan frontend secara bersamaan.
4. Pada terminal pertama, jalankan backend dengan perintah berikut:

```bash
cd backend
npm install
npm start
```

Backend akan berjalan pada http://127.0.0.1:3000.

5. Pada terminal kedua, jalankan frontend dengan perintah berikut:

```bash
cd frontend
npm install
npm run dev
```

6. Buka http://localhost:5173 pada browser untuk mengakses aplikasi ITSelera.

Database SQLite dan data awal akan dibuat secara otomatis ketika backend pertama kali dijalankan.

## Notes

- Pengguna dapat melihat tenant, melihat menu, dan memasukkan produk ke keranjang tanpa login. Namun, pengguna wajib login sebelum melakukan checkout.
- Akun yang baru terdaftar secara otomatis memiliki role Mahasiswa, sedangkan akun tenant dibuat oleh admin melalui menu Kelola Tenant.
- Mahasiswa dapat memesan dari beberapa tenant dalam satu kali checkout dan pembayaran.
- Biaya layanan sebesar Rp500 dikenakan satu kali untuk setiap checkout, meskipun pesanan berasal dari beberapa tenant.
- Setiap tenant memiliki nomor antrean, estimasi waktu, dan status pesanan yang berbeda.
- Jumlah maksimal pemesanan adalah 10 porsi untuk setiap jenis menu dalam satu checkout.
- Pembayaran harus diselesaikan dalam waktu maksimal 5 menit.
- Menu dengan stok habis dan tenant yang sedang tutup tidak dapat dipesan.
- Mahasiswa hanya dapat membatalkan pesanan sebelum pesanan mulai diproses oleh tenant.
- Chat dapat digunakan sejak pesanan dibayar hingga pesanan siap diambil.
- Rating dan ulasan hanya dapat diberikan satu kali untuk setiap pesanan yang telah selesai.
- Pembayaran QRIS dan pengembalian dana masih berupa simulasi, belum terintegrasi dengan payment gateway asli.
- Data tetap tersimpan dalam database SQLite meskipun aplikasi atau server ditutup.

## User yang Sudah Terdaftar secara Default

Masukkan email atau NRP dan password berikut untuk mengakses aplikasi sesuai dengan role masing-masing.

**Mahasiswa**

```txt
email    = budi@student.its.ac.id
NRP      = 5056241099
password = mhs123
role     = Mahasiswa
```

**Tenant 1 – Dapur Nusantara**

```txt
email    = tenant1@itselera.id
password = tenant123
role     = Tenant
```

**Tenant 2 – Mie & Bakso Mas Joko**

```txt
email    = tenant2@itselera.id
password = tenant123
role     = Tenant
```

**Tenant 3 – Es & Jus Segar**

```txt
email    = tenant3@itselera.id
password = tenant123
role     = Tenant
```

**Tenant 4 – Ayam Geprek Sambal Ijo**

```txt
email    = tenant4@itselera.id
password = tenant123
role     = Tenant
```

**Admin Kampus**

```txt
email    = admin@itselera.id
password = admin123
role     = Admin
```

## Reset Database

Jika ingin mengembalikan aplikasi ke kondisi data awal, hentikan backend terlebih dahulu, kemudian jalankan perintah berikut pada folder backend:

```bash
npm run reset-db
npm start
```

**PENTING:** Reset database akan menghapus seluruh perubahan data, akun tambahan, menu, pesanan, dan transaksi yang telah dibuat.

## Technology Stack

- Frontend: React, Vite, JavaScript, CSS
- Backend: Node.js, Express.js
- Database: SQLite
- API: REST API
- Authentication: Session Token dan Password Hashing (Scrypt + Salt)

## Struktur Repository

```txt
ITSelera/
├── backend/     # API, database, dan logika bisnis
├── frontend/    # Antarmuka pengguna
└── docs/        # ERD dan dokumentasi aturan bisnis
```

## Dokumentasi

- [Entity Relationship Diagram (ERD)](docs/ERD.png)
- [Aturan Bisnis ITSelera](docs/ATURAN_BISNIS.md)
- [Kredit Foto](docs/KREDIT_FOTO.md)
