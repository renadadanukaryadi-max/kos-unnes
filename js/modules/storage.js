/**
 * Wrapper LocalStorage untuk data KosUNNES.
 * Menggunakan nama AppStorage agar tidak menimpa Web Storage API bawaan browser.
 * Semua modul data wajib melewati AppStorage agar migrasi ke backend mudah dilakukan.
 */
const AppStorage = {
  DATA_VERSION: '3',
  KEYS: {
    KOS: 'kosunnes_kos',
    DATA_VERSION: 'kosunnes_data_version',
    FAVORITES: 'kosunnes_favorites',
    BOOKINGS: 'kosunnes_bookings',
    USER: 'kosunnes_user',
    USERS: 'kosunnes_users',
    REVIEWS: 'kosunnes_reviews',
    ROOM_LOGS: 'kosunnes_room_logs',
    ADS: 'kosunnes_ads',
    CHAT_THREADS: 'kosunnes_chat_threads',
    CHAT_MESSAGES: 'kosunnes_chat_messages',
    SEED_FLAG: 'kosunnes_demo_seeded_v1'
  },

  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.warn('Gagal membaca localStorage:', err);
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      if (typeof AppSync !== 'undefined' && typeof AppSync.broadcast === 'function') {
        AppSync.broadcast(key);
      }
      return true;
    } catch (err) {
      console.warn('Gagal menyimpan ke localStorage:', err);
      return false;
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(key);
      if (typeof AppSync !== 'undefined' && typeof AppSync.broadcast === 'function') {
        AppSync.broadcast(key);
      }
    } catch (err) {
      console.warn('Gagal menghapus key localStorage:', err);
    }
  },

  /**
   * Menghitung status ketersediaan kamar dari jumlah kamar tersedia.
   * Sumber kebenaran tunggal untuk status kamar.
   */
  deriveRoomStatus(count) {
    const n = Number(count) || 0;
    if (n <= 0) return 'Penuh';
    if (n <= 2) return 'Terbatas';
    return 'Tersedia';
  },

  /**
   * Menormalisasi satu objek kos agar selalu memiliki field terbaru tanpa merusak data lama.
   */
  _normalizeKos(kos) {
    const rawKamar = Number(kos.kamarTersedia);
    const kamarTersedia = Number.isFinite(rawKamar) && rawKamar >= 0 ? rawKamar : 0;
    const rawTotal = Number(kos.totalKamar);
    const totalKamar =
      Number.isFinite(rawTotal) && rawTotal >= kamarTersedia && rawTotal > 0
        ? rawTotal
        : Math.max(kamarTersedia, 5);

    const normalized = {
      ...kos,
      totalKamar,
      kamarTersedia: Math.min(kamarTersedia, totalKamar),
      ownerId: kos.ownerId !== undefined ? kos.ownerId : null
    };
    normalized.statusKamar = this.deriveRoomStatus(normalized.kamarTersedia);
    delete normalized.populer;
    return normalized;
  },

  /**
   * Migrasi non-destruktif saat versi data berubah.
   * Tidak menimpa kos tambahan, edit admin, booking, user, iklan, maupun chat.
   */
  migrate() {
    const storedKos = this.get(this.KEYS.KOS, null);
    if (Array.isArray(storedKos) && storedKos.length > 0) {
      const migratedKos = storedKos.map((k) => this._normalizeKos(k));
      this.set(this.KEYS.KOS, migratedKos);
    } else if (typeof KOS_DATA !== 'undefined') {
      const seeded = KOS_DATA.map((k) => this._normalizeKos(k));
      this.set(this.KEYS.KOS, seeded);
    }

    // Migrasi booking lama: tambahkan riwayatStatus & cocokkan userId via email bila memungkinkan
    const bookings = this.get(this.KEYS.BOOKINGS, null);
    if (Array.isArray(bookings) && bookings.length > 0) {
      const users = this.get(this.KEYS.USERS, []);
      let changed = false;
      const migratedBookings = bookings.map((b) => {
        const next = { ...b };
        if (next.userId === undefined) {
          const emailLower = String(next.email || '').trim().toLowerCase();
          const matchedUser = Array.isArray(users)
            ? users.find((u) => String(u.email || '').trim().toLowerCase() === emailLower)
            : null;
          next.userId = matchedUser ? matchedUser.id : null;
          changed = true;
        }
        if (!Array.isArray(next.riwayatStatus)) {
          next.riwayatStatus = [
            {
              status: next.status || 'Menunggu Konfirmasi',
              waktu: next.createdAt || new Date().toISOString(),
              oleh: 'sistem'
            }
          ];
          changed = true;
        }
        if (next.dikonfirmasiOleh === undefined) {
          next.dikonfirmasiOleh = null;
          changed = true;
        }
        if (next.dikonfirmasiPada === undefined) {
          next.dikonfirmasiPada = null;
          changed = true;
        }
        if (next.alasanBatal === undefined) {
          next.alasanBatal = null;
          changed = true;
        }
        return next;
      });
      if (changed) {
        this.set(this.KEYS.BOOKINGS, migratedBookings);
      }
    }

    try {
      localStorage.setItem(this.KEYS.DATA_VERSION, this.DATA_VERSION);
    } catch (err) {
      console.warn('Gagal menyimpan versi data:', err);
    }
  },

  /**
   * Mengambil daftar kos dari localStorage.
   * Jika versi data berubah, jalankan migrasi non-destruktif.
   * Hanya seed dari KOS_DATA jika storage kosong atau korup.
   */
  getKosList() {
    let currentVer = null;
    try {
      currentVer = localStorage.getItem(this.KEYS.DATA_VERSION);
    } catch (err) {
      currentVer = null;
    }

    const stored = this.get(this.KEYS.KOS, null);

    if (currentVer !== this.DATA_VERSION) {
      this.migrate();
      return this.get(this.KEYS.KOS, []);
    }

    if (Array.isArray(stored) && stored.length > 0) {
      return stored;
    }

    if (typeof KOS_DATA !== 'undefined') {
      const seeded = KOS_DATA.map((k) => this._normalizeKos(k));
      this.set(this.KEYS.KOS, seeded);
      try {
        localStorage.setItem(this.KEYS.DATA_VERSION, this.DATA_VERSION);
      } catch (err) {
        // abaikan
      }
      return seeded;
    }
    return [];
  },

  /**
   * Mereset daftar kos ke data default dan membersihkan iklan yang menunjuk kos yang sudah tidak ada.
   * Akun pengguna, pemilik, booking, dan chat tidak dihapus.
   */
  resetKosToDefault() {
    if (typeof KOS_DATA === 'undefined') return [];
    const defaultKos = KOS_DATA.map((k) => this._normalizeKos({ ...k, ownerId: null }));
    this.set(this.KEYS.KOS, defaultKos);
    try {
      localStorage.setItem(this.KEYS.DATA_VERSION, this.DATA_VERSION);
    } catch (err) {
      // abaikan
    }

    // Bersihkan iklan yang menunjuk kos yang hilang
    const validIds = new Set(defaultKos.map((k) => k.id));
    const ads = this.get(this.KEYS.ADS, []);
    if (Array.isArray(ads) && ads.length > 0) {
      const cleanedAds = ads.filter((ad) => validIds.has(ad.kosId));
      if (cleanedAds.length !== ads.length) {
        this.set(this.KEYS.ADS, cleanedAds);
      }
    }

    return defaultKos;
  }
};
