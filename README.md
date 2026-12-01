# KosUNNES — Platform Pencarian & Pemesanan Kos Sekitar UNNES

**Tagline:** *Temukan Kos Nyaman, Dekat Kampus, dan Sesuai Budget.*

KosUNNES adalah prototype website interaktif (dummy) yang mengadaptasi konsep Mamikos, dikhususkan untuk membantu mahasiswa Universitas Negeri Semarang (UNNES) dalam mencari, membandingkan, dan mensimulasikan pemesanan kos di kawasan Gunungpati dan sekitarnya (Sekaran, Banaran, Patemon, Kalisegoro, Trangkil, Sumurejo).

> **Catatan Simulasi & Keamanan:**
> - Seluruh nama, harga, foto, alamat, ulasan, dan status ketersediaan merupakan data simulasi, bukan penawaran kos sungguhan.
> - Aplikasi berjalan murni di sisi klien (*client-side prototype* tanpa backend) dengan penyimpanan `localStorage` dan hashing SHA-256 pada kata sandi.
> - Fitur **Lupa Sandi** menampilkan simulasi kotak masuk email langsung di halaman login untuk kode verifikasi 6 digit karena tidak terhubung dengan server SMTP eksternal.

## Teknologi yang Digunakan
- **Struktur:** HTML5
- **Desain:** CSS3 (Palet Navy `#000741`, Deep Blue `#062A78`, Blue `#095BAF`, Gold `#E9AD17`, Yellow `#EEDD55`, dan Light Neutral `#EFF0F0`)
- **Interaksi:** Vanilla JavaScript (ES6+)
- **Penyimpanan Dummy:** Browser `localStorage` (`AppStorage` dengan versioning data)
- **Ikon:** Lucide Icons (`0.469.0`)
- **Tipografi:** Poppins & Inter (Google Fonts)

## Akun & Akses Admin
- Pendaftaran pengguna mahasiswa mendukung berbagai domain email (termasuk `gmail.com`, `students.unnes.ac.id`, dll.).
- Halaman `/admin/*` dilindungi pemeriksaan peran (`role: 'admin'`). Terdapat **2 akun admin** yang dikonfigurasi dengan hash SHA-256 pada `js/modules/auth.js`:
  - `admin.utama@kosunnes.id`
  - `admin.operasional@kosunnes.id`

## Cara Menjalankan
Buka `index.html` menggunakan **Live Server** (VS Code) atau server statis lokal lainnya agar seluruh navigasi dan aset berjalan optimal.
