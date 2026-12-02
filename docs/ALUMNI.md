# Jejak Alumni

## Halaman dan akses

- `/alumni`: direktori publik dengan pencarian nama, jenjang MI/MTs, tahun lulus, dan pagination 12 profil.
- `/alumni/isi-data`: form pendataan tanpa login. Tautan tersedia pada submenu Tentang Kami, footer, halaman About, dan direktori.
- Data disimpan di Google Sheets melalui Apps Script; situs tetap Astro statis dengan satu Vercel Function `api/alumni.ts`. Tidak ada dependency baru.

## Pengelolaan

Database privat: [Jejak Alumni — Madrasah Khairul Falah](https://docs.google.com/spreadsheets/d/1vP3IbvYP7KnERgTeGdxJOV_oXqssEM3ikzFmjbFfMbM/edit#gid=1150766991).

Gunakan tab **Alumni**. Jangan mengubah urutan atau nama kolom A:N. Kolom A berisi ID unik untuk mencegah duplikasi pengiriman ulang. Jangan menghapus baris judul.

| Kolom | Isi | Penggunaan |
| --- | --- | --- |
| A–B | ID, waktu kirim UTC | Internal |
| C–I | Nama, jenjang, tahun lulus, kota, kegiatan, instansi, cerita | Publik hanya jika L = TRUE dan M = published |
| J–K | WhatsApp, email | Selalu privat |
| L | Izin publikasi | Boolean TRUE/FALSE, sesuai pilihan alumni |
| M | Status | published / private / hidden |
| N | Versi persetujuan | Internal |

Untuk mengoreksi data, perbarui sel yang sesuai. Untuk menarik profil dari website, ubah kolom **M menjadi `hidden`**. Jangan menerbitkan profil yang kolom L-nya FALSE tanpa persetujuan baru dari alumni. Perubahan terlihat saat direktori dimuat ulang.

Jangan mengaktifkan “Anyone with the link” atau “Publish to web” pada spreadsheet ini. Akses admin dikelola melalui berbagi Google Sheets kepada pengelola yang berwenang. Website tidak menyediakan login admin terpisah.

## Koneksi

Proyek Google: [Apps Script Jejak Alumni](https://script.google.com/home/projects/1aOl3V2TGLHzV2_inVYbkjUYu-6w4Tlg2gpj1fcP623iDL_XaYcd4ork3/edit).

Kode sumber disimpan di `apps-script/alumni/Code.gs`. Fungsi `setupDatabase()` membuat database sekali dan menyimpan ID-nya di Script Properties; pemanggilan ulang menggunakan database yang sama.

Script Properties: `ALUMNI_SHEET_ID`, `ALUMNI_API_SECRET`.
Vercel server environment variables: `ALUMNI_SCRIPT_URL`, `ALUMNI_API_SECRET`.
Keduanya tidak memakai awalan PUBLIC_; jangan menaruh kunci pada kode sumber atau log.

Apps Script diterbitkan sebagai Web app, Execute as Me, akses Anyone. Setiap pembacaan/penulisan tetap memerlukan shared secret dari Vercel. GET langsung pada Apps Script hanya memberikan informasi kesehatan layanan, tanpa isi database. Setelah memperbarui Code.gs, gunakan Manage deployments → Edit → New version agar URL yang sama memakai kode terbaru.

## Validasi dan privasi

Nama, jenjang, tahun lulus, dan persetujuan penyimpanan wajib diisi. Izin publikasi opsional dan tidak dicentang otomatis. Persetujuan penyimpanan dan versi kebijakan tersimpan pada record. Kontak opsional; data rumah rinci, NIK, dan tanggal lahir tidak diminta.

Proxy dan Apps Script menggunakan daftar kolom publik eksplisit. Isian ditampilkan sebagai teks, bukan HTML. Formula spreadsheet dinetralkan. Penulisan memakai script lock dan ID pengiriman untuk mencegah duplikasi saat retry. Rate limit dasar: maksimal 5 pengiriman baru per 15 menit per hash alamat koneksi; Google CacheService bersifat best effort, bukan layanan anti-bot khusus. Alamat IP asli tidak disimpan ke spreadsheet.

Nama/profil merupakan isian mandiri alumni, belum merupakan verifikasi identitas oleh madrasah. Admin dapat menyembunyikan isian bermasalah melalui kolom Status. Kuota dan ketersediaan Apps Script/Sheets mengikuti akun Google pemilik.

## Verifikasi

`npm run build`, `npm run check`, `node scripts/verify-site.mjs`, `node scripts/verify-alumni.mjs`.

Preview dengan backend Google asli: `node --env-file=.env.local scripts/preview-alumni.mjs`, lalu buka `http://127.0.0.1:4324/alumni`. File `.env.local` diabaikan Git. Server preview hanya mendengarkan loopback.

Alur browser diuji untuk isian privat dan publik, pencarian nama/jenjang/tahun, menu mobile, ukuran 320/768 piksel, dan desktop. Semua record bertanda UJI SISTEM dibersihkan dari lembar data sebelum penerbitan.

Referensi: [Google Apps Script Web apps](https://developers.google.com/apps-script/guides/web), [LockService](https://developers.google.com/apps-script/reference/lock/), [Vercel Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js).
