# Jasa Pindahan Kos Balunijuk

Aplikasi ini terdiri dari web React dan API Express yang berjalan di terminal dan port terpisah. Database menggunakan MySQL.

## Menjalankan aplikasi

Persyaratan: Node.js 18+, npm, dan MySQL 8.0.16+ (mendukung validasi `CHECK`).

1. Siapkan database dengan menjalankan `backend/database/schema.sql` pada MySQL.
2. Salin `backend/.env.example` menjadi `backend/.env`, lalu isi kredensial MySQL.
3. Di terminal pertama:
   ```powershell
   cd backend
   npm install
   npm run dev
   ```
   API berjalan di `http://localhost:4000`.
4. Di terminal kedua:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Buka URL yang dicetak Vite (biasanya `http://localhost:5173`).

5. Untuk database lama, jalankan migrasi lokasi, pencarian, Plus Code, status, dan alasan geocoding di `backend/database/`. Masukkan kandidat dari `backend/database/seed-balunijuk-22-candidates.sql`, lalu dari folder `backend` jalankan `node scripts/geocode-map-locations.js` atau panggil `POST /api/locations/geocode` sebagai admin. Hasil yang tidak dapat diverifikasi tetap tanpa koordinat; pusat tampilan peta adalah Balun Ijuk (`-2.0642, 106.0682`), bukan Pangkalpinang.

## Fitur aplikasi saat ini

- Halaman layanan dengan tarif dasar armada/kru, paket pindahan kos, promo, dan panduan pindahan sekitar Balunijuk.
- Form pemesanan armada/kru atau paket, dengan alamat asal/tujuan, tanggal, kontak, dan catatan.
- API untuk membaca layanan, paket, promo/panduan, serta menyimpan pemesanan.
- Login JWT dengan peran Pengguna/Admin; dashboard Admin untuk melihat pesanan dan mengubah statusnya.
- Halaman login menjadi tampilan awal; Admin yang berhasil masuk langsung ke dashboard pesanan, sementara Pengguna masuk ke beranda setelah sesi diverifikasi.
- Peta Leaflet/OpenStreetMap berpusat di Balun Ijuk (`-2.0642, 106.0682`) untuk memilih titik jemput dan tujuan. Marker kos berasal dari database dan hanya ditampilkan setelah koordinat valid tersedia.
- Skema MySQL menyimpan katalog layanan, paket, promo, panduan, pelanggan/pemesanan, dan detail tarif saat pemesanan dibuat.

## Pengembangan berikutnya

Fitur yang diperlukan untuk operasional penuh: pengelolaan harga dan konten, konfirmasi/penjadwalan kru dan armada, notifikasi WhatsApp, pembayaran dan bukti transaksi, pelacakan status pesanan, kalender ketersediaan armada, serta laporan pemesanan. Integrasi pembayaran/notifikasi perlu kredensial penyedia dan aturan operasional yang dipilih sebelum diaktifkan.
