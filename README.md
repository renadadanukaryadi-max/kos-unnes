# KosUNNES — Platform Pencarian & Pemesanan Kos Sekitar UNNES

**Tagline:** *Temukan Kos Nyaman, Dekat Kampus, dan Sesuai Budget.*

KosUNNES adalah prototype website interaktif berbasis HTML5, CSS3, dan Vanilla JavaScript (ES6+) yang dikhususkan untuk membantu mahasiswa Universitas Negeri Semarang (UNNES) mencari, membandingkan, memesan kos, dan berkomunikasi dengan admin di kawasan Gunungpati dan sekitarnya (Sekaran, Banaran, Patemon, Kalisegoro, Trangkil, Sumurejo).

> **Batasan Prototype (`localStorage`):**
> - Aplikasi ini berjalan **murni di sisi klien tanpa backend/database**. Seluruh data (kos, akun pemilik, iklan, pesanan, riwayat kamar, dan chat) disimpan di `localStorage` browser masing-masing perangkat.
> - **Sinkronisasi antar tab (`BroadcastChannel` + event `storage`) hanya bekerja di browser dan perangkat yang sama** — perubahan dari HP pemilik tidak otomatis muncul di laptop admin atau mahasiswa.
> - Tidak ada pembayaran online, email SMTP sungguhan, maupun notifikasi push. Pembayaran sewa kos dan slot iklan Top 3 dilakukan manual di luar sistem (via WhatsApp).
> - Seluruh data kos, akun demo, dan iklan bawaan adalah data simulasi/demo.

## Peran Pengguna (Role)
1. **Mahasiswa (`student`)** — Daftar mandiri, cari/filter kos, favorit & perbandingan, pesan kos (wajib login, alur 2 langkah ke WhatsApp Admin), lihat riwayat pemesanan pribadi dengan timeline status, dan chat langsung dengan Admin.
2. **Pemilik Kos (`pemilik`)** — Akun dibuat oleh Admin (tidak bisa daftar sendiri). Dapat masuk ke `/pemilik/*` untuk melihat ringkasan kos & pesanan masuk (read-only) serta memperbarui jumlah kamar tersedia secara offline (tercatat di `kosunnes_room_logs`).
3. **Admin (`admin`)** — 2 akun admin terdaftar dengan hash SHA-256 pada `js/modules/auth.js`:
   - `admin.utama@kosunnes.id`
   - `admin.operasional@kosunnes.id`

## Kredensial Demo Pemilik (Otomatis Seed Sekali)
Seed demo (`js/data/seed.js`) otomatis membuat 2 akun pemilik dan 2 iklan Top 3 aktif saat aplikasi pertama kali dibuka (tidak menimpa data yang sudah ada):
- **Pemilik Kos Harmoni:** `pemilik.harmoni@kosunnes.id` / `Pemilik123!`
- **Pemilik Kos Green House:** `pemilik.greenhouse@kosunnes.id` / `Pemilik123!`

> Untuk keamanan, ganti nomor WhatsApp admin pada `js/data/config.js`:
> ```js
> const APP_CONFIG = {
>   ADMIN_WA: '6281200001001', // format internasional tanpa '+' atau '0' di depan
>   ADMIN_WA_LABEL: 'Admin KosUNNES',
>   AD_MAX_SLOTS: 3,
>   AD_DURATION_PRESETS: [7, 14, 30]
> };
> ```

## Struktur Folder Baru
```
kos-unnes/
├── admin/
│   ├── dashboard.html
│   ├── kelola-kos.html
│   ├── tambah-kos.html
│   ├── kelola-pemilik.html    # Kelola akun pemilik kos
│   ├── kelola-iklan.html      # Kelola slot iklan Top 3
│   ├── kelola-pemesanan.html  # ACC / tolak / WA pemesan
│   └── chat.html              # Inbox chat admin (2 panel)
├── pemilik/
│   ├── dashboard.html         # Ringkasan kos, pesanan read-only, log
│   └── kelola-kamar.html      # Update jumlah kamar offline + riwayat
├── css/
│   └── chat.css               # Stylesheet khusus chat & admin inbox
├── js/
│   ├── data/
│   │   ├── config.js          # APP_CONFIG (ADMIN_WA, AD_MAX_SLOTS, dll.)
│   │   └── seed.js            # Seed demo idempoten (sekali jalan)
│   ├── modules/
│   │   ├── sync.js            # Sinkronisasi antar tab (BroadcastChannel + storage)
│   │   ├── owner.js           # OwnerModule (CRUD pemilik, update kamar, room logs)
│   │   ├── ads.js             # AdModule (Top 3 Kos Terbaik, anti-bentrok)
│   │   └── chat.js            # ChatModule (thread & pesan, XSS-safe)
│   ├── admin/
│   │   ├── kelola-pemilik.js
│   │   ├── kelola-iklan.js
│   │   └── chat.js
│   ├── owner/
│   │   ├── dashboard.js
│   │   └── kelola-kamar.js
│   └── pages/
│       └── chat.js
└── chat.html                  # Halaman chat mahasiswa dengan admin
```

## Alur Pemesanan Baru
1. Mahasiswa login & mengisi formulir pemesanan di `pemesanan.html`.
2. Klik **Tinjau Pesanan** untuk memeriksa ringkasan biaya dan data pemesan.
3. Klik **Konfirmasi & Kirim ke Admin via WhatsApp** → pesanan tersimpan (`Menunggu Konfirmasi`) dan tab WhatsApp Admin terbuka dengan pesan terformat otomatis.
4. Admin meninjau pesanan di `admin/kelola-pemesanan.html`, menghubungi pemesan via WA bila perlu, lalu klik **ACC / Konfirmasi** (stok kamar −1, tercatat di log kamar) atau **Tolak / Batalkan**.
5. Mahasiswa memantau status & timeline di `riwayat.html` (hanya menampilkan pesanan miliknya sendiri).

## Cara Menguji 3 Role Bersamaan di 3 Tab
Karena checkbox **"Ingat saya di perangkat ini"** default tidak dicentang, sesi login disimpan di `sessionStorage` (terpisah per tab):
1. Jalankan server statis lokal (mis. `npx serve .` atau `python3 -m http.server`).
2. **Tab 1:** Login sebagai Admin → buka `admin/dashboard.html`.
3. **Tab 2:** Login sebagai Pemilik (`pemilik.harmoni@kosunnes.id`) → buka `pemilik/kelola-kamar.html`.
4. **Tab 3:** Daftar / Login sebagai Mahasiswa → buka `index.html`, `pemesanan.html`, `riwayat.html`, atau `chat.html`.
5. Setiap perubahan kamar, iklan, booking, atau pesan chat akan tersinkron otomatis ke tab lain pada browser yang sama.
