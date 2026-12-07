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
- `GET /api/locations` — daftar pin kos/patokan yang sudah disimpan; wajib memakai token valid.
- `POST /api/locations/geocode` — jalankan geocoding Nominatim batch untuk semua kos aktif tanpa koordinat; wajib memakai token admin. Pencarian dibatasi viewbox Balun Ijuk dan hanya menyimpan hasil yang cocok nama, tipe penginapan, serta reverse-geocode Desa Balun Ijuk/Kabupaten Bangka.
- `PUT /api/locations/:slug` — simpan atau perbarui pin lokasi/Plus Code; wajib memakai token admin. Kirim `latitude` dan `longitude` sebagai angka JSON, atau keduanya `null` untuk menandai pin belum diverifikasi.
- `DELETE /api/locations/:slug` — menonaktifkan listing kos secara aman (soft delete); wajib memakai token admin.

Jika database sudah dipakai, jalankan blok `CREATE TABLE users` dari `backend/database/schema.sql` untuk menambahkan tabel akun; tabel dan data aplikasi yang ada tidak dihapus.
Untuk database lama yang tabel `bookings`-nya belum memiliki kolom jarak, jalankan [`database/migrate-booking-distance.sql`](./database/migrate-booking-distance.sql) satu kali. Migrasi ini hanya menambahkan kolom nullable dan mempertahankan semua pesanan yang ada.
Untuk menambahkan penyimpanan pin pada database lama, jalankan migrasi lokasi, pencarian, Plus Code, dan status geocoding satu kali, misalnya dari root proyek:

```sh
mysql -u USER_DATABASE -p jasa_pindahan_kos_balunijuk < backend/database/migrate-map-locations.sql
mysql -u USER_DATABASE -p jasa_pindahan_kos_balunijuk < backend/database/migrate-map-search.sql
mysql -u USER_DATABASE -p jasa_pindahan_kos_balunijuk < backend/database/migrate-map-plus-code.sql
mysql -u USER_DATABASE -p jasa_pindahan_kos_balunijuk < backend/database/migrate-map-geocoding-status.sql
```

Jalankan `migrate-map-geocoding-status.sql` dan `migrate-map-geocoding-reason.sql` hanya untuk database yang memakai tabel lokasi versi lama; database baru dari `schema.sql` sudah memiliki kolom tersebut. Migrasi hanya menambah kolom dan tidak menghapus data. Tabel koordinat menggunakan `DECIMAL(10,7) NULL`.

Skema `map_locations` menyimpan `id` unik, `name`, `address`, `latitude`, `longitude`, `plus_code`, dan `is_active`. `geocoding_status` menyimpan status `pending`, `found`, `not_found`, `ambiguous`, atau `manual_verified`; `geocoding_checked_at` mencatat waktu pemeriksaan. Kos tanpa pasangan koordinat asli tidak muncul sebagai marker.

Daftar 22 kandidat yang diberikan pengguna dapat dimasukkan setelah migrasi:

```sh
mysql -u USER_DATABASE -p jasa_pindahan_kos_balunijuk < backend/database/seed-balunijuk-22-candidates.sql
```

Seed memakai `INSERT IGNORE`, tidak mengubah data yang sudah ada, dan sengaja mengisi latitude, longitude, serta Plus Code sebagai `NULL`. Setelah seed, jalankan proses pencarian batch berikut dari folder `backend`:

```sh
node scripts/geocode-map-locations.js
```

Skrip dan endpoint API memakai layanan yang sama. Nominatim tidak memerlukan API key; backend mengirim User-Agent yang dapat dikonfigurasi, membatasi pencarian ke viewbox Balun Ijuk, memberi jeda minimal 1,1 detik per permintaan, lalu memeriksa alamat reverse-geocode dan tipe objek penginapan. Koordinat di luar desa dan hasil seperti kafe, sekolah, atau tempat umum ditolak. Hasil ambigu/tidak ditemukan tetap `NULL` dengan alasan tercatat; tidak ada koordinat tebakan.

Untuk memeriksa kos yang perlu diverifikasi:

```sql
SELECT slug, name, address
FROM map_locations
WHERE category = 'kost'
  AND is_active = 1
  AND (latitude IS NULL OR longitude IS NULL)
ORDER BY name;
```

Koordinat harus dikirim dengan titik desimal, misalnya sebagai angka JSON (`{"latitude":-2.069861,"longitude":106.077528}`), bukan string dengan koma pemisah desimal. Latitude yang valid berada pada rentang `-90` sampai `90`, longitude `-180` sampai `180`; backend membulatkan nilai hingga tujuh angka desimal dan menolak pasangan koordinat yang tidak lengkap.

Untuk pengembangan, kredensial bawaan admin adalah `admin` / `admin123`; pengguna dapat mendaftar dari halaman login. Sebelum deployment, atur `JWT_SECRET` dengan nilai acak yang kuat dan `ADMIN_PASSWORD_HASH` berupa hash bcrypt untuk kata sandi admin (buat dengan `bcrypt.hashSync(password, 10)` dari paket `bcryptjs`). API menolak berjalan dalam mode production jika kedua nilai tersebut belum diatur.

