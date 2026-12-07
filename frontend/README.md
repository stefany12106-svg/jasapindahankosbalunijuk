# Frontend web

React + Vite + Tailwind CSS. Jalankan dari folder `frontend` dengan `npm install` lalu `npm run dev`. Saat development, frontend memanggil API melalui `/api`; proxy Vite meneruskannya ke `http://localhost:4000`. Atur `VITE_API_URL` bila alamat API berbeda dan restart Vite setelah mengubah `.env`. Untuk build production, default API tetap `http://localhost:4000/api`.

## Peta lokasi pindahan

Peta menggunakan Leaflet dan tile OpenStreetMap. Tampilan awal berpusat di Balun Ijuk, sekitar UBB. Marker kos dibaca dari tabel `map_locations`; kos dengan koordinat `NULL` tetap muncul di daftar admin untuk diverifikasi tetapi tidak diberi marker palsu. Admin dapat mengatur pin dengan klik/geser di peta atau mengisi koordinat asli melalui form kelola data.

