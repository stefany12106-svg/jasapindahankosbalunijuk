# Backend API

Express API untuk katalog dan pemesanan. Jalankan dari folder `backend` dengan `npm install` lalu `npm run dev`. Atur koneksi pada `.env` berdasarkan `.env.example`.

Endpoint:
- `GET /api/health`
- `GET /api/services`
- `GET /api/packages`
- `GET /api/promotions`
- `GET /api/guides`
- `POST /api/bookings` — tipe `crew` atau `package`; menyimpan alamat, koordinat jemput/tujuan opsional, jarak garis lurus hasil hitung server, estimasi harga, dan status `pending`.
- `POST /api/auth/login` — menerima `role: "user"` atau `role: "admin"` dan mengembalikan JWT; role yang tidak dikirim tetap dianggap admin untuk kompatibilitas klien lama.
- `POST /api/auth/register` — membuat akun pengguna dengan password bcrypt dan langsung mengembalikan sesi pengguna.
- `GET /api/auth/me` — mengembalikan profil dari JWT yang valid.
- `GET /api/bookings` — daftar pesanan; wajib memakai `Authorization: Bearer <token>`.
- `PATCH /api/bookings/:id/status` — ubah status pesanan; wajib memakai token admin (token pengguna mendapat HTTP 403).

Jika database sudah dipakai, jalankan blok `CREATE TABLE users` dari `backend/database/schema.sql` untuk menambahkan tabel akun; tabel dan data aplikasi yang ada tidak dihapus.
Untuk database lama yang tabel `bookings`-nya belum memiliki kolom jarak, jalankan [`database/migrate-booking-distance.sql`](./database/migrate-booking-distance.sql) satu kali. Migrasi ini hanya menambahkan kolom nullable dan mempertahankan semua pesanan yang ada.

Untuk pengembangan, kredensial bawaan admin adalah `admin` / `admin123`; pengguna dapat mendaftar dari halaman login. Sebelum deployment, atur `JWT_SECRET` dengan nilai acak yang kuat dan `ADMIN_PASSWORD_HASH` berupa hash bcrypt untuk kata sandi admin (buat dengan `bcrypt.hashSync(password, 10)` dari paket `bcryptjs`). API menolak berjalan dalam mode production jika kedua nilai tersebut belum diatur.

