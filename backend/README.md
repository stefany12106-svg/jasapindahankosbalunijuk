# Backend API

Express API untuk katalog dan pemesanan. Jalankan dari folder `backend` dengan `npm install` lalu `npm run dev`. Atur koneksi pada `.env` berdasarkan `.env.example`.

Endpoint:
- `GET /api/health`
- `GET /api/services`
- `GET /api/packages`
- `GET /api/promotions`
- `GET /api/guides`
- `POST /api/bookings` — tipe `crew` atau `package`; menyimpan estimasi harga dan status `pending`.

