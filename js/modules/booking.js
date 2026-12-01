/**
 * Modul simulasi pemesanan kos, pengelolaan stok kamar, & riwayat pemesanan.
 */
const BookingModule = {
  STATUS: {
    PENDING: 'Menunggu Konfirmasi',
    CONFIRMED: 'Dikonfirmasi',
    CANCELLED: 'Dibatalkan'
  },

  getAll() {
    return AppStorage.get(AppStorage.KEYS.BOOKINGS, []);
  },

  _deriveRoomStatus(count) {
    if (count <= 0) return 'Penuh';
    if (count <= 2) return 'Terbatas';
    return 'Tersedia';
  },

  _adjustKosStock(kosId, delta) {
    const kosList = AppStorage.getKosList();
    let adjusted = true;
    const updatedKos = kosList.map((k) => {
      if (k.id !== kosId) return k;
      const current = Number(k.kamarTersedia) || 0;
      const next = current + delta;
      if (next < 0) {
        adjusted = false;
        return k;
      }
      return {
        ...k,
        kamarTersedia: next,
        statusKamar: this._deriveRoomStatus(next)
      };
    });

    if (adjusted) {
      AppStorage.set(AppStorage.KEYS.KOS, updatedKos);
    }
    return adjusted;
  },

  create({ kos, namaPemesan, whatsapp, email, tanggalMulai, durasi, catatan = '' }) {
    const currentKos =
      AppStorage.getKosList().find((k) => k.id === kos.id) || kos;
    if ((Number(currentKos.kamarTersedia) || 0) <= 0) {
      return {
        ok: false,
        message: 'Maaf, kamar pada kos ini sudah penuh dan tidak dapat dipesan.'
      };
    }

    const cleanWa = whatsapp.trim().replace(/[\s\-().]/g, '');
    const cleanEmail = email.trim().toLowerCase();
    const existing = this.getAll();

    const hasDuplicate = existing.some(
      (b) =>
        b.kosId === currentKos.id &&
        b.status !== this.STATUS.CANCELLED &&
        (b.email.toLowerCase() === cleanEmail ||
          b.whatsapp.replace(/[\s\-().]/g, '') === cleanWa)
    );

    if (hasDuplicate) {
      return {
        ok: false,
        message: 'Anda sudah memiliki pesanan aktif untuk kos ini. Cek di Riwayat Pemesanan.'
      };
    }

    const durasiBulan = Number(durasi) || 1;
    const totalBiaya = currentKos.harga * durasiBulan;
    const now = new Date();
    const tanggalPemesanan = now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const booking = {
      id: `BK-${Date.now().toString().slice(-6)}`,
      kosId: currentKos.id,
      namaKos: currentKos.nama,
      lokasiKos: currentKos.lokasi,
      fotoKos: currentKos.foto,
      hargaBulanan: currentKos.harga,
      namaPemesan: namaPemesan.trim(),
      whatsapp: whatsapp.trim(),
      email: email.trim(),
      tanggalMulai,
      durasi: durasiBulan,
      totalBiaya,
      catatan: catatan.trim(),
      tanggalPemesanan,
      status: this.STATUS.PENDING
    };

    AppStorage.set(AppStorage.KEYS.BOOKINGS, [booking, ...existing]);
    return { ok: true, booking };
  },

  updateStatus(bookingId, newStatus) {
    const bookings = this.getAll();
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return { ok: false, bookings, message: 'Pesanan tidak ditemukan.' };

    const prevStatus = target.status;
    if (prevStatus !== this.STATUS.CONFIRMED && newStatus === this.STATUS.CONFIRMED) {
      const ok = this._adjustKosStock(target.kosId, -1);
      if (!ok) {
        return {
          ok: false,
          bookings,
          message: 'Stok kamar sudah penuh (0 kamar), pesanan tidak dapat dikonfirmasi.'
        };
      }
    } else if (prevStatus === this.STATUS.CONFIRMED && newStatus !== this.STATUS.CONFIRMED) {
      this._adjustKosStock(target.kosId, 1);
    }

    const updated = bookings.map((b) =>
      b.id === bookingId ? { ...b, status: newStatus } : b
    );
    AppStorage.set(AppStorage.KEYS.BOOKINGS, updated);
    return { ok: true, bookings: updated };
  }
};
