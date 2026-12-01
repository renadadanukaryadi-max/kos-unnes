/**
 * Wrapper LocalStorage untuk data simulasi KosUNNES.
 * Menggunakan nama AppStorage agar tidak menimpa Web Storage API bawaan browser.
 */
const AppStorage = {
  DATA_VERSION: '2',
  KEYS: {
    KOS: 'kosunnes_kos',
    DATA_VERSION: 'kosunnes_data_version',
    FAVORITES: 'kosunnes_favorites',
    BOOKINGS: 'kosunnes_bookings',
    USER: 'kosunnes_user',
    REVIEWS: 'kosunnes_reviews'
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
      return true;
    } catch (err) {
      console.warn('Gagal menyimpan ke localStorage:', err);
      return false;
    }
  },

  /**
   * Mengambil daftar kos dari localStorage.
   * Jika versi data berubah atau belum ada, sinkronkan ulang dari KOS_DATA default.
   */
  getKosList() {
    const currentVer = localStorage.getItem(this.KEYS.DATA_VERSION);
    const stored = this.get(this.KEYS.KOS, null);

    if (currentVer === this.DATA_VERSION && Array.isArray(stored) && stored.length > 0) {
      return stored;
    }

    if (typeof KOS_DATA !== 'undefined') {
      this.set(this.KEYS.KOS, KOS_DATA);
      localStorage.setItem(this.KEYS.DATA_VERSION, this.DATA_VERSION);
      return KOS_DATA;
    }
    return [];
  },

  resetKosToDefault() {
    if (typeof KOS_DATA !== 'undefined') {
      this.set(this.KEYS.KOS, KOS_DATA);
      localStorage.setItem(this.KEYS.DATA_VERSION, this.DATA_VERSION);
      return KOS_DATA;
    }
    return [];
  }
};
