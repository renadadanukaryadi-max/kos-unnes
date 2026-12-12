/**
 * Data dummy kos-kosan di sekitar UNNES.
 * Seluruh nama, harga, foto, alamat, ulasan, dan status ketersediaan merupakan data simulasi.
 */
const KOS_DATA = [
  {
    id: 'kos-harmoni',
    nama: 'Kos Harmoni',
    lokasi: 'Sekaran',
    alamat: 'Jl. Taman Siswa No. 14, Sekaran, Gunungpati, Semarang',
    jarakKm: 0.4,
    jarakText: '400 m dari Gerbang Utama UNNES',
    tipe: 'Putri',
    harga: 700000,
    totalKamar: 10,
    kamarTersedia: 4,
    statusKamar: 'Tersedia',
    ownerId: null,
    rating: 4.7,
    jumlahUlasan: 3,
    fasilitas: ['Wi-Fi', 'Kamar Mandi Dalam', 'Dapur', 'Tempat Parkir', 'Laundry'],
    fasilitasKamar: ['Kasur Springbed', 'Lemari Pakaian', 'Meja Belajar', 'Kamar Mandi Dalam', 'Kipas Angin'],
    fasilitasUmum: ['Wi-Fi 50 Mbps', 'Dapur Bersama', 'Kulkas Bersama', 'Parkir Motor Luas', 'Jemuran Tertutup'],
    peraturan: [
      'Jam malam pukul 22.30 WIB (gerbang dikunci)',
      'Tamu lawan jenis dilarang masuk kamar',
      'Dilarang membawa hewan peliharaan',
      'Wajib menjaga kebersihan area bersama'
    ],
    jamAkses: '05.00 - 22.30 WIB (Akses kunci gerbang untuk penghuni)',
    pemilik: {
      nama: 'Ibu Siti Rahmawati',
      telepon: '0812-3456-7801 (Simulasi)'
    },
    deskripsi: 'Kos putri bersih dan aman di jantung Sekaran. Hanya 5 menit jalan kaki menuju gerbang utama UNNES, dekat warung makan, fotokopi, dan minimarket.',
    foto: 'assets/images/kos/kos-1.svg',
    galeri: [
      'assets/images/kos/kos-1.svg',
      'assets/images/kos/room-interior.svg',
      'assets/images/kos/common-area.svg'
    ],
    reviews: [
      {
        nama: 'Nadia Putri (FBS)',
        rating: 5,
        createdAt: '2026-11-18T09:30:00+07:00',
        komentar: 'Jalan kaki ke gerbang utama cuma 5 menit, kamar mandi dalam bersih dan ibu kosnya ramah.'
      },
      {
        nama: 'Aulia Rahma (FIP)',
        rating: 5,
        createdAt: '2026-11-04T14:15:00+07:00',
        komentar: 'Dapur bersama rapi dan ada kulkas, cocok banget buat mahasiswa baru.'
      },
      {
        nama: 'Salsa Maharani (FE)',
        rating: 4,
        createdAt: '2026-10-22T19:00:00+07:00',
        komentar: 'Lingkungan tenang dan aman, jemuran tertutup jadi tidak khawatir saat musim hujan.'
      }
    ]
  },
  {
    id: 'kos-green-house',
    nama: 'Kos Green House',
    lokasi: 'Banaran',
    alamat: 'Jl. Banaran Raya Gang Melati No. 8, Banaran, Gunungpati',
    jarakKm: 0.8,
    jarakText: '800 m dari Kampus UNNES',
    tipe: 'Putra',
    harga: 650000,
    totalKamar: 8,
    kamarTersedia: 3,
    statusKamar: 'Tersedia',
    ownerId: null,
    rating: 4.5,
    jumlahUlasan: 2,
    fasilitas: ['Wi-Fi', 'Tempat Parkir', 'Dapur', 'Laundry'],
    fasilitasKamar: ['Kasur Busa Tebal', 'Lemari 2 Pintu', 'Meja & Kursi', 'Ventilasi Udara Baik'],
    fasilitasUmum: ['Wi-Fi Cepat', 'Dapur & Kompor Gas', 'Parkir Motor Berkanopi', 'Area Santai / Gazebo'],
    peraturan: [
      'Akses 24 jam dengan kunci masing-masing',
      'Dilarang membuat keributan di atas pukul 23.00 WIB',
      'Tamu menginap wajib lapor pengelola'
    ],
    jamAkses: '24 Jam',
    pemilik: {
      nama: 'Bapak Hendro Susilo',
      telepon: '0813-2233-4402 (Simulasi)'
    },
    deskripsi: 'Kos putra asri dan sejuk di Banaran. Cocok untuk mahasiswa yang menginginkan lingkungan tenang namun tetap dekat dengan area kampus UNNES.',
    foto: 'assets/images/kos/kos-2.svg',
    galeri: [
      'assets/images/kos/kos-2.svg',
      'assets/images/kos/room-interior.svg',
      'assets/images/kos/common-area.svg'
    ],
    reviews: [
      {
        nama: 'Rizky Pratama (FIK)',
        rating: 5,
        createdAt: '2026-11-12T10:00:00+07:00',
        komentar: 'Parkiran motor ada kanopinya jadi aman dari panas dan hujan, akses ke FIK dekat.'
      },
      {
        nama: 'Bagas Adi (FT)',
        rating: 4,
        createdAt: '2026-10-28T16:45:00+07:00',
        komentar: 'Wi-Fi stabil buat nugas malam dan suasananya tidak bising.'
      }
    ]
  },
  {
    id: 'kos-asri-residence',
    nama: 'Kos Asri Residence',
    lokasi: 'Patemon',
    alamat: 'Jl. Raya Patemon No. 27, Patemon, Gunungpati, Semarang',
    jarakKm: 1.3,
    jarakText: '1,3 km dari Kampus UNNES',
    tipe: 'Campur',
    harga: 850000,
    totalKamar: 12,
    kamarTersedia: 2,
    statusKamar: 'Terbatas',
    ownerId: null,
    rating: 4.8,
    jumlahUlasan: 3,
    fasilitas: ['Wi-Fi', 'Kamar Mandi Dalam', 'AC', 'Tempat Parkir', 'Dapur', 'Laundry'],
    fasilitasKamar: ['AC', 'Kamar Mandi Dalam + Shower', 'Kasur Springbed', 'Meja Kerja', 'Lemari Minimalis'],
    fasilitasUmum: ['Wi-Fi Fiber Optic', 'CCTV 24 Jam', 'Parkir Motor & Mobil', 'Dapur Bersih', 'Layanan Laundry'],
    peraturan: [
      'Area putra dan putri dipisah lantai',
      'Tamu berkunjung maksimal pukul 21.00 WIB di ruang tamu',
      'Menjaga ketenangan dan kebersihan bersama'
    ],
    jamAkses: '24 Jam (Akses Kartu/Kunci)',
    pemilik: {
      nama: 'Ibu Ratna Kusuma',
      telepon: '0815-6677-8803 (Simulasi)'
    },
    deskripsi: 'Hunian kos modern berfasilitas lengkap dengan AC dan kamar mandi dalam. Berada di kawasan Patemon yang ramai kuliner dan mudah dijangkau.',
    foto: 'assets/images/kos/kos-3.svg',
    galeri: [
      'assets/images/kos/kos-3.svg',
      'assets/images/kos/room-interior.svg',
      'assets/images/kos/common-area.svg'
    ],
    reviews: [
      {
        nama: 'Dimas Saputra (FMIPA)',
        rating: 5,
        createdAt: '2026-11-20T11:20:00+07:00',
        komentar: 'AC dingin, shower lancar, dan banyak warung makan di sekitar Patemon.'
      },
      {
        nama: 'Dina Amelia (FH)',
        rating: 5,
        createdAt: '2026-11-08T13:10:00+07:00',
        komentar: 'Meskipun tipe campur tapi lantainya terpisah dan ada CCTV, terasa aman.'
      },
      {
        nama: 'Farhan Hakim (FT)',
        rating: 4,
        createdAt: '2026-10-15T17:40:00+07:00',
        komentar: 'Parkiran luas bahkan muat mobil saat orang tua berkunjung.'
      }
    ]
  },
  {
    id: 'kos-mawar-indah',
    nama: 'Kos Mawar Indah',
    lokasi: 'Sekaran',
    alamat: 'Jl. Sekaran Raya No. 45, Sekaran, Gunungpati, Semarang',
    jarakKm: 0.3,
    jarakText: '300 m dari Gerbang UNNES',
    tipe: 'Putri',
    harga: 750000,
    totalKamar: 10,
    kamarTersedia: 5,
    statusKamar: 'Tersedia',
    ownerId: null,
    rating: 4.5,
    jumlahUlasan: 2,
    fasilitas: ['Wi-Fi', 'Kamar Mandi Dalam', 'Tempat Parkir', 'Dapur'],
    fasilitasKamar: ['Kasur', 'Lemari', 'Meja Belajar', 'Kamar Mandi Dalam', 'Jendela Tirai'],
    fasilitasUmum: ['Wi-Fi Stabil', 'Dapur Umum', 'Dispenser Air Minum', 'Parkir Motor Aman'],
    peraturan: [
      'Jam malam pukul 22.00 WIB',
      'Khusus mahasiswi aktif UNNES',
      'Dilarang merokok di dalam area kos'
    ],
    jamAkses: '05.00 - 22.00 WIB',
    pemilik: {
      nama: 'Ibu Endang Lestari',
      telepon: '0817-8899-0004 (Simulasi)'
    },
    deskripsi: 'Pilihan favorit mahasiswi baru UNNES karena jaraknya yang sangat dekat dengan fakultas dan pusat jajanan Sekaran.',
    foto: 'assets/images/kos/kos-4.svg',
    galeri: [
      'assets/images/kos/kos-4.svg',
      'assets/images/kos/room-interior.svg',
      'assets/images/kos/common-area.svg'
    ],
    reviews: [
      {
        nama: 'Tari Wulandari (FBS)',
        rating: 5,
        createdAt: '2026-11-19T08:15:00+07:00',
        komentar: 'Jarak ke kampus dekat sekali, tidak perlu naik motor kalau kuliah pagi.'
      },
      {
        nama: 'Maya Kusuma (FIP)',
        rating: 4,
        createdAt: '2026-10-30T20:00:00+07:00',
        komentar: 'Air bersih dan sudah ada dispenser bersama di koridor.'
      }
    ]
  },
  {
    id: 'kos-student-house',
    nama: 'Kos Student House',
    lokasi: 'Kalisegoro',
    alamat: 'Jl. Kalisegoro Indah Blok B2, Kalisegoro, Gunungpati',
    jarakKm: 1.6,
    jarakText: '1,6 km dari Kampus UNNES',
    tipe: 'Putra',
    harga: 600000,
    totalKamar: 10,
    kamarTersedia: 6,
    statusKamar: 'Tersedia',
    ownerId: null,
    rating: 4.5,
    jumlahUlasan: 2,
    fasilitas: ['Wi-Fi', 'Tempat Parkir', 'Dapur'],
    fasilitasKamar: ['Kasur', 'Meja Belajar', 'Lemari Pakaian', 'Kipas Angin'],
    fasilitasUmum: ['Wi-Fi', 'Ruang Diskusi Bersama', 'Parkir Motor Luas', 'Dapur Bersama'],
    peraturan: [
      'Akses 24 jam bagi penghuni',
      'Wajib menjaga ketertiban lingkungan warga',
      'Pembayaran sewa maksimal tanggal 5 setiap bulan'
    ],
    jamAkses: '24 Jam',
    pemilik: {
      nama: 'Bapak Agus Wijaya',
      telepon: '0819-1122-3305 (Simulasi)'
    },
    deskripsi: 'Kos ekonomis ramah kantong mahasiswa di Kalisegoro. Lingkungan tenang, sangat mendukung untuk mengerjakan tugas kuliah dan skripsi.',
    foto: 'assets/images/kos/kos-5.svg',
    galeri: [
      'assets/images/kos/kos-5.svg',
      'assets/images/kos/room-interior.svg',
      'assets/images/kos/common-area.svg'
    ],
    reviews: [
      {
        nama: 'Yoga Perdana (FE)',
        rating: 5,
        createdAt: '2026-11-11T15:00:00+07:00',
        komentar: 'Harga sangat terjangkau dan ada ruang diskusi bersama untuk kerja kelompok.'
      },
      {
        nama: 'Ilham Firdaus (FISIP)',
        rating: 4,
        createdAt: '2026-10-18T12:30:00+07:00',
        komentar: 'Tenang banget buat skripsian, bapak kos juga responsif.'
      }
    ]
  },
  {
    id: 'kos-garden-view',
    nama: 'Kos Garden View',
    lokasi: 'Trangkil',
    alamat: 'Jl. Trangkil Sejahtera No. 12, Trangkil, Gunungpati',
    jarakKm: 1.9,
    jarakText: '1,9 km dari Kampus UNNES',
    tipe: 'Campur',
    harga: 900000,
    totalKamar: 6,
    kamarTersedia: 1,
    statusKamar: 'Terbatas',
    ownerId: null,
    rating: 5.0,
    jumlahUlasan: 2,
    fasilitas: ['Wi-Fi', 'Kamar Mandi Dalam', 'AC', 'Tempat Parkir', 'Dapur', 'Laundry'],
    fasilitasKamar: ['AC Inverter', 'Kamar Mandi Dalam + Water Heater', 'Springbed', 'Meja Kerja Luas', 'Balkon Mini'],
    fasilitasUmum: ['Wi-Fi High Speed', 'Taman Asri', 'Parkir Luas & CCTV', 'Dapur Modern', 'Free Laundry 10kg/bln'],
    peraturan: [
      'Menjaga kebersihan taman dan koridor',
      'Tamu wajib melapor ke penjaga kos',
      'Dilarang membawa barang terlarang'
    ],
    jamAkses: '24 Jam (Penjaga Kos Siaga)',
    pemilik: {
      nama: 'Bapak & Ibu Darmawan',
      telepon: '0821-4455-6606 (Simulasi)'
    },
    deskripsi: 'Kos eksklusif dengan pemandangan taman asri di Trangkil. Dilengkapi AC, water heater, dan layanan laundry bulanan.',
    foto: 'assets/images/kos/kos-6.svg',
    galeri: [
      'assets/images/kos/kos-6.svg',
      'assets/images/kos/room-interior.svg',
      'assets/images/kos/common-area.svg'
    ],
    reviews: [
      {
        nama: 'Kevin Wijaya (FT)',
        rating: 5,
        createdAt: '2026-11-21T18:20:00+07:00',
        komentar: 'Fasilitas paling lengkap yang pernah saya tempati, free laundry sangat membantu.'
      },
      {
        nama: 'Clarissa Putri (FE)',
        rating: 5,
        createdAt: '2026-11-02T10:10:00+07:00',
        komentar: 'Ada balkon mini dan water heater, udaranya di Trangkil juga sejuk.'
      }
    ]
  },
  {
    id: 'kos-taman-sari',
    nama: 'Kos Taman Sari',
    lokasi: 'Sumurejo',
    alamat: 'Jl. Sumurejo Asri No. 9, Sumurejo, Gunungpati',
    jarakKm: 2.1,
    jarakText: '2,1 km dari Kampus UNNES',
    tipe: 'Putri',
    harga: 680000,
    totalKamar: 8,
    kamarTersedia: 4,
    statusKamar: 'Tersedia',
    ownerId: null,
    rating: 4.5,
    jumlahUlasan: 2,
    fasilitas: ['Wi-Fi', 'Kamar Mandi Dalam', 'Tempat Parkir', 'Laundry'],
    fasilitasKamar: ['Kasur', 'Lemari', 'Meja Belajar', 'Kamar Mandi Dalam'],
    fasilitasUmum: ['Wi-Fi', 'Ruang Tamu', 'Parkir Motor', 'Mesin Cuci Bersama'],
    peraturan: [
      'Jam malam pukul 22.00 WIB',
      'Wajib menjaga kebersihan kamar mandi dan koridor'
    ],
    jamAkses: '05.00 - 22.00 WIB',
    pemilik: {
      nama: 'Ibu Kartini',
      telepon: '0822-7788-9907 (Simulasi)'
    },
    deskripsi: 'Kos putri nyaman di kawasan Sumurejo dengan sirkulasi udara sejuk, jauh dari kebisingan namun tetap terjangkau ke kampus.',
    foto: 'assets/images/kos/kos-7.svg',
    galeri: [
      'assets/images/kos/kos-7.svg',
      'assets/images/kos/room-interior.svg',
      'assets/images/kos/common-area.svg'
    ],
    reviews: [
      {
        nama: 'Putri Anggraini (FMIPA)',
        rating: 5,
        createdAt: '2026-11-15T16:00:00+07:00',
        komentar: 'Sudah ada mesin cuci bersama dan harga masih di bawah 700 ribu dengan kamar mandi dalam.'
      },
      {
        nama: 'Lina Marlina (FIP)',
        rating: 4,
        createdAt: '2026-10-25T11:45:00+07:00',
        komentar: 'Agak masuk sedikit tapi suasananya tenang dan nyaman untuk istirahat.'
      }
    ]
  },
  {
    id: 'kos-graha-cendekia',
    nama: 'Kos Graha Cendekia',
    lokasi: 'Banaran',
    alamat: 'Jl. Banaran Barat No. 31, Banaran, Gunungpati',
    jarakKm: 0.9,
    jarakText: '900 m dari Kampus UNNES',
    tipe: 'Campur',
    harga: 800000,
    totalKamar: 8,
    kamarTersedia: 0,
    statusKamar: 'Penuh',
    ownerId: null,
    rating: 4.5,
    jumlahUlasan: 2,
    fasilitas: ['Wi-Fi', 'Kamar Mandi Dalam', 'AC', 'Tempat Parkir', 'Dapur'],
    fasilitasKamar: ['AC', 'Kamar Mandi Dalam', 'Kasur & Bantal', 'Meja Belajar'],
    fasilitasUmum: ['Wi-Fi', 'CCTV', 'Dapur Bersama', 'Parkir Motor'],
    peraturan: [
      'Akses 24 jam',
      'Tamu di ruang tamu maksimal pukul 21.30 WIB'
    ],
    jamAkses: '24 Jam',
    pemilik: {
      nama: 'Bapak Prasetyo',
      telepon: '0852-9900-1108 (Simulasi)'
    },
    deskripsi: 'Kos campur strategis di Banaran Barat dengan fasilitas AC dan kamar mandi dalam, berjarak kurang dari 1 km dari UNNES.',
    foto: 'assets/images/kos/kos-8.svg',
    galeri: [
      'assets/images/kos/kos-8.svg',
      'assets/images/kos/room-interior.svg',
      'assets/images/kos/common-area.svg'
    ],
    reviews: [
      {
        nama: 'Reza Mahendra (FT)',
        rating: 5,
        createdAt: '2026-11-01T09:10:00+07:00',
        komentar: 'Kamarnya selalu penuh karena dekat kampus dan harganya pas untuk kamar AC.'
      },
      {
        nama: 'Nabila Azzahra (FE)',
        rating: 4,
        createdAt: '2026-10-12T14:50:00+07:00',
        komentar: 'Lokasi strategis di Banaran Barat, akses jalan lebar.'
      }
    ]
  }
];
