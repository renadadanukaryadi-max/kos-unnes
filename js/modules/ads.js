/**
 * Modul pengelolaan iklan "Top 3 Kos Terbaik" (slot berbayar manual via admin).
 * Status iklan selalu dihitung secara dinamis dari tanggalMulai, tanggalSelesai, dan dihentikan.
 */
const AdModule = {
  _getMaxSlots() {
    return (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.AD_MAX_SLOTS) || 3;
  },

  _todayStr() {
    if (typeof KosUtils !== 'undefined' && typeof KosUtils.getLocalDateString === 'function') {
      return KosUtils.getLocalDateString(0);
    }
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  },

  _addDays(dateStr, days) {
    const [y, m, d] = String(dateStr).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    dt.setDate(dt.getDate() + Number(days || 0));
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  },

  _rangesOverlap(startA, endA, startB, endB) {
    return startA <= endB && startB <= endA;
  },

  listAll() {
    const ads = AppStorage.get(AppStorage.KEYS.ADS, []);
    return Array.isArray(ads) ? ads : [];
  },

  /**
   * Menghitung status iklan tanpa menyimpannya ke storage:
   * 'Dihentikan' | 'Terjadwal' | 'Aktif' | 'Berakhir'
   */
  getStatus(ad, refDate = null) {
    if (!ad) return 'Berakhir';
    if (ad.dihentikan) return 'Dihentikan';
    const today = refDate || this._todayStr();
    if (today < ad.tanggalMulai) return 'Terjadwal';
    if (today > ad.tanggalSelesai) return 'Berakhir';
    return 'Aktif';
  },

  getDaysRemaining(ad, refDate = null) {
    if (!ad || ad.dihentikan) return 0;
    const today = refDate || this._todayStr();
    if (today > ad.tanggalSelesai) return 0;
    const start = new Date(`${today}T00:00:00`);
    const end = new Date(`${ad.tanggalSelesai}T00:00:00`);
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff + 1);
  },

  /**
   * Mengambil iklan aktif hari ini, diurutkan per slot (1..3), maks AD_MAX_SLOTS.
   * Hanya menyertakan iklan yang kos-nya masih ada.
   */
  getActive(refDate = null) {
    const today = refDate || this._todayStr();
    const kosMap = new Map(AppStorage.getKosList().map((k) => [k.id, k]));
    return this.listAll()
      .filter((ad) => this.getStatus(ad, today) === 'Aktif' && kosMap.has(ad.kosId))
      .sort((a, b) => Number(a.slot) - Number(b.slot))
      .slice(0, this._getMaxSlots())
      .map((ad) => ({ ...ad, kos: kosMap.get(ad.kosId) }));
  },

  /**
   * Menyarankan nomor slot (1..3) yang kosong untuk rentang tanggal tertentu.
   */
  suggestAvailableSlot(tanggalMulai, tanggalSelesai, excludeAdId = null) {
    const maxSlots = this._getMaxSlots();
    const activeOrScheduled = this.listAll().filter(
      (ad) =>
        !ad.dihentikan &&
        ad.id !== excludeAdId &&
        this._rangesOverlap(ad.tanggalMulai, ad.tanggalSelesai, tanggalMulai, tanggalSelesai)
    );
    const usedSlots = new Set(activeOrScheduled.map((a) => Number(a.slot)));
    for (let s = 1; s <= maxSlots; s += 1) {
      if (!usedSlots.has(s)) return s;
    }
    return null;
  },

  _validate(data, excludeAdId = null) {
    const maxSlots = this._getMaxSlots();
    const kos = AppStorage.getKosList().find((k) => k.id === data.kosId);
    if (!kos) {
      return { ok: false, message: 'Kos yang dipilih tidak ditemukan.' };
    }

    const slot = Number(data.slot);
    if (!Number.isInteger(slot) || slot < 1 || slot > maxSlots) {
      return { ok: false, message: `Nomor slot harus antara 1 hingga ${maxSlots}.` };
    }

    const mulai = String(data.tanggalMulai || '').trim();
    const selesai = String(data.tanggalSelesai || '').trim();
    if (!mulai || !selesai) {
      return { ok: false, message: 'Tanggal mulai dan selesai wajib diisi.' };
    }
    if (selesai < mulai) {
      return { ok: false, message: 'Tanggal selesai harus setelah atau sama dengan tanggal mulai.' };
    }

    const biaya = Number(data.biaya);
    if (!Number.isFinite(biaya) || biaya < 0) {
      return { ok: false, message: 'Biaya iklan tidak boleh bernilai negatif.' };
    }

    const overlappingAds = this.listAll().filter(
      (ad) =>
        !ad.dihentikan &&
        ad.id !== excludeAdId &&
        this._rangesOverlap(ad.tanggalMulai, ad.tanggalSelesai, mulai, selesai)
    );

    if (overlappingAds.some((ad) => ad.kosId === data.kosId)) {
      return {
        ok: false,
        message: 'Kos ini sudah memiliki iklan aktif/terjadwal pada periode yang tumpang tindih.'
      };
    }

    if (overlappingAds.some((ad) => Number(ad.slot) === slot)) {
      return {
        ok: false,
        message: `Slot #${slot} sudah terpakai pada periode tersebut. Pilih slot atau tanggal lain.`
      };
    }

    if (overlappingAds.length >= maxSlots) {
      return {
        ok: false,
        message: `Semua ${maxSlots} slot iklan sudah penuh pada periode tersebut.`
      };
    }

    const warnings = [];
    if ((Number(kos.kamarTersedia) || 0) <= 0) {
      warnings.push(`Perhatian: "${kos.nama}" saat ini sedang Penuh (0 kamar tersedia).`);
    }

    return { ok: true, kos, slot, mulai, selesai, biaya, warnings };
  },

  create(data, actor) {
    if (!actor || actor.role !== 'admin') {
      return { ok: false, message: 'Hanya Admin yang dapat menambahkan iklan.' };
    }
    const v = this._validate(data, null);
    if (!v.ok) return v;

    const ad = {
      id: `ad-${Date.now()}`,
      kosId: v.kos.id,
      slot: v.slot,
      tanggalMulai: v.mulai,
      tanggalSelesai: v.selesai,
      biaya: v.biaya,
      metodeBayar: String(data.metodeBayar || 'WhatsApp').trim(),
      refBayar: String(data.refBayar || '').trim(),
      catatan: String(data.catatan || '').trim(),
      dihentikan: false,
      dibuatOleh: actor.id,
      createdAt: new Date().toISOString()
    };

    const all = this.listAll();
    AppStorage.set(AppStorage.KEYS.ADS, [ad, ...all]);
    return { ok: true, ad, warnings: v.warnings };
  },

  update(adId, patch, actor) {
    if (!actor || actor.role !== 'admin') {
      return { ok: false, message: 'Hanya Admin yang dapat mengubah iklan.' };
    }
    const all = this.listAll();
    const target = all.find((a) => a.id === adId);
    if (!target) return { ok: false, message: 'Iklan tidak ditemukan.' };

    const merged = { ...target, ...patch };
    if (!merged.dihentikan) {
      const v = this._validate(merged, adId);
      if (!v.ok) return v;
      merged.slot = v.slot;
      merged.tanggalMulai = v.mulai;
      merged.tanggalSelesai = v.selesai;
      merged.biaya = v.biaya;
    }

    const updated = all.map((a) => (a.id === adId ? merged : a));
    AppStorage.set(AppStorage.KEYS.ADS, updated);
    return { ok: true, ad: merged };
  },

  extend(adId, days, actor) {
    if (!actor || actor.role !== 'admin') {
      return { ok: false, message: 'Hanya Admin yang dapat memperpanjang iklan.' };
    }
    const all = this.listAll();
    const target = all.find((a) => a.id === adId);
    if (!target) return { ok: false, message: 'Iklan tidak ditemukan.' };

    const today = this._todayStr();
    const baseDate = target.tanggalSelesai >= today ? target.tanggalSelesai : today;
    const nextEnd = this._addDays(baseDate, Number(days) || 7);

    return this.update(adId, { tanggalSelesai: nextEnd, dihentikan: false }, actor);
  },

  stop(adId, actor) {
    if (!actor || actor.role !== 'admin') {
      return { ok: false, message: 'Hanya Admin yang dapat menghentikan iklan.' };
    }
    const all = this.listAll();
    if (!all.some((a) => a.id === adId)) {
      return { ok: false, message: 'Iklan tidak ditemukan.' };
    }
    const updated = all.map((a) => (a.id === adId ? { ...a, dihentikan: true } : a));
    AppStorage.set(AppStorage.KEYS.ADS, updated);
    return { ok: true };
  },

  remove(adId, actor) {
    if (!actor || actor.role !== 'admin') {
      return { ok: false, message: 'Hanya Admin yang dapat menghapus iklan.' };
    }
    const all = this.listAll();
    const updated = all.filter((a) => a.id !== adId);
    AppStorage.set(AppStorage.KEYS.ADS, updated);
    return { ok: true };
  },

  removeByKosId(kosId) {
    const all = this.listAll();
    const updated = all.filter((a) => a.kosId !== kosId);
    if (updated.length !== all.length) {
      AppStorage.set(AppStorage.KEYS.ADS, updated);
    }
  },

  getTotalRevenue() {
    return this.listAll().reduce((sum, ad) => sum + (Number(ad.biaya) || 0), 0);
  }
};
