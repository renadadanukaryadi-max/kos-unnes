/**
 * Modul sinkronisasi data antar tab pada browser yang sama.
 * Menggunakan BroadcastChannel('kosunnes') dengan fallback event window 'storage'.
 */
const AppSync = {
  CHANNEL_NAME: 'kosunnes',
  _channel: null,
  _listeners: [],
  _initialized: false,

  init() {
    if (this._initialized) return;
    this._initialized = true;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this._channel = new BroadcastChannel(this.CHANNEL_NAME);
        this._channel.addEventListener('message', (event) => {
          const data = event && event.data;
          if (data && data.key) {
            this._notify(data.key, data.source || 'broadcast');
          }
        });
      } catch (err) {
        this._channel = null;
      }
    }

    window.addEventListener('storage', (event) => {
      if (event && event.key) {
        this._notify(event.key, 'storage');
      }
    });
  },

  /**
   * Mengirim notifikasi perubahan data ke tab lain (dan listener lokal jika perlu).
   * @param {string} key
   */
  broadcast(key) {
    if (!key) return;
    this.init();
    if (this._channel) {
      try {
        this._channel.postMessage({ key, ts: Date.now(), source: 'broadcast' });
      } catch (err) {
        // Abaikan jika channel tertutup
      }
    }
  },

  /**
   * Mendaftarkan callback yang dipanggil saat suatu key localStorage berubah.
   * @param {(key: string, source: string) => void} callback
   * @returns {() => void} fungsi unsubscribe
   */
  onDataChange(callback) {
    if (typeof callback !== 'function') return () => {};
    this.init();
    this._listeners.push(callback);
    return () => {
      this._listeners = this._listeners.filter((fn) => fn !== callback);
    };
  },

  _notify(key, source) {
    this._listeners.forEach((fn) => {
      try {
        fn(key, source);
      } catch (err) {
        console.warn('Error pada listener AppSync:', err);
      }
    });
  }
};

// Aktifkan sinkronisasi segera saat modul dimuat
AppSync.init();
