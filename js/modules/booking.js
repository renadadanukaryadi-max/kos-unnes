/**
 * Modul pemesanan kos, pengelolaan stok kamar, & riwayat pemesanan per user.
 * Konstanta status dipertahankan: Menunggu Konfirmasi, Dikonfirmasi, Dibatalkan.
 */
const BookingModule = {
  STATUS: {
    PENDING: 'Menunggu Konfirmasi',
    CONFIRMED: 'Dikonfirmasi',
    CANCELLED: 'Dibatalkan'
  },

  getAll() {
    const list = AppStorage.get(AppStorage.KEYS.BOOKINGS, []);
    return Array.isArray(list) ? list : [];
  },

  getByUser(userId) {
    if (!userId) return [];
    return this.getAll().filter((b) => b.userId === userId);
  },

  _deriveRoomStatus(count) {
    if (typeof KosUtils !== 'undefined' && typeof KosUtils.deriveRoomStatus === 'function') {
      return KosUtils.deriveRoomStatus(count);
    }
    return AppStorage.deriveRoomStatus(count);
  },

  _writeRoomLog({ kosId, namaKos, actor, dari, ke, alasan, catatan }) {
    if (typeof OwnerModule !== 'undefined' && typeof OwnerModule.addRoomLog === 'function') {
      OwnerModule.addRoomLog({ kosId, namaKos, actor, dari, ke, alasan, catatan });
      return;
    }
    const maxLogs = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.ROOM_LOG_MAX) || 300;
    const logs = AppStorage.get(AppStorage.KEYS.ROOM_LOGS, []);
    const entry = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      kosId,
      namaKos,
      oleh: {
        id: actor ? actor.id : 'sistem',
        nama: actor ? actor.nama : 'Sistem',
        role: actor ? actor.role : 'sistem'
      },
      waktu: new Date().toISOString(),
      dari: Number(dari) || 0,
      ke: Number(ke) || 0,
      alasan,
      catatan: String(catatan || '').trim()
    };
    AppStorage.set(AppStorage.KEYS.ROOM_LOGS, [entry, ...(Array.isArray(logs) ? logs : [])].slice(0, maxLogs));
  },

  _adjustKosStock(kosId, delta, actor, alasan, catatan) {
    const kosList = AppStorage.getKosList();
    let adjusted = true;
    let changedInfo = null;

    const updatedKos = kosList.map((k) => {
      if (k.id !== kosId) return k;
      const current = Number(k.kamarTersedia) || 0;
      const total = Number(k.totalKamar) || Math.max(current, 5);
      const next = current + delta;
      if (next < 0) {
        adjusted = false;
        return k;
      }
      const clampedNext = Math.min(next, total);
      changedInfo = { kosId: k.id, namaKos: k.nama, dari: current, ke: clampedNext };
      return {
        ...k,
        totalKamar: total,
        kamarTersedia: clampedNext,
        statusKamar: this._deriveRoomStatus(clampedNext)
      };
    });

    if (adjusted && changedInfo) {
      AppStorage.set(AppStorage.KEYS.KOS, updatedKos);
      this._writeRoomLog({
        ...changedInfo,
        actor,
        alasan,
        catatan
      });
    }
    return adjusted;
  },

  buildAdminWaMessage(booking) {
    return [
      'Halo Admin KosUNNES, saya ingin mengonfirmasi pemesanan kos:',
      '',
      `Kode Pesanan   : ${booking.id}`,
      `Kos            : ${booking.namaKos} (${booking.lokasiKos || 'Gunungpati'})`,
      `Nama           : ${booking.namaPemesan}`,
      `No. WhatsApp   : ${booking.whatsapp}`,
      `Email          : ${booking.email}`,
      `Mulai Sewa     : ${booking.tanggalMulai}`,
      `Durasi         : ${booking.durasi} bulan`,
      `Total Estimasi : ${KosUtils.formatRupiah(booking.totalBiaya)}`,
      `Catatan        : ${booking.catatan || '-'}`,
      '',
      'Mohon konfirmasinya. Terima kasih.'
    ].join('\n');
  },

  create({ kos, namaPemesan, whatsapp, email, tanggalMulai, durasi, catatan = '' }, actor = null) {
    const user = actor || (typeof AuthModule !== 'undefined' ? AuthModule.getCurrentUser() : null);
    if (!user || user.role !== 'student') {
      return {
        ok: false,
        message: 'Pemesanan hanya dapat dilakukan oleh akun mahasiswa yang sedang masuk.'
      };
    }

    const currentKos = AppStorage.getKosList().find((k) => k.id === kos.id) || kos;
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
        (b.userId === user.id ||
          String(b.email || '').toLowerCase() === cleanEmail ||
          String(b.whatsapp || '').replace(/[\s\-().]/g, '') === cleanWa)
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
      userId: user.id,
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
      createdAt: now.toISOString(),
      status: this.STATUS.PENDING,
      riwayatStatus: [
        {
          status: this.STATUS.PENDING,
          waktu: now.toISOString(),
          oleh: user.nama
        }
      ],
      dikonfirmasiOleh: null,
      dikonfirmasiPada: null,
      alasanBatal: null
    };

    AppStorage.set(AppStorage.KEYS.BOOKINGS, [booking, ...existing]);
    return { ok: true, booking };
  },

  /**
   * Memperbarui status pesanan dengan validasi actor:
   * - Hanya admin yang boleh mengonfirmasi (ACC) atau membatalkan pesanan orang lain.
   * - Mahasiswa hanya boleh membatalkan pesanan miliknya sendiri yang masih Menunggu Konfirmasi.
   */
  updateStatus(bookingId, newStatus, actor = null, alasanBatal = '') {
    const user = actor || (typeof AuthModule !== 'undefined' ? AuthModule.getCurrentUser() : null);
    if (!user) {
      return { ok: false, bookings: this.getAll(), message: 'Silakan masuk terlebih dahulu.' };
    }

    const bookings = this.getAll();
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return { ok: false, bookings, message: 'Pesanan tidak ditemukan.' };

    const isAdmin = user.role === 'admin';
    const isOwnerStudent = user.role === 'student' && target.userId === user.id;

    if (!isAdmin) {
      if (newStatus !== this.STATUS.CANCELLED) {
        return { ok: false, bookings, message: 'Hanya Admin yang dapat mengonfirmasi pesanan.' };
      }
      if (!isOwnerStudent || target.status !== this.STATUS.PENDING) {
        return {
          ok: false,
          bookings,
          message: 'Anda hanya dapat membatalkan pesanan milik sendiri yang masih Menunggu Konfirmasi.'
        };
      }
    }

    const prevStatus = target.status;
    if (prevStatus !== this.STATUS.CONFIRMED && newStatus === this.STATUS.CONFIRMED) {
      const ok = this._adjustKosStock(
        target.kosId,
        -1,
        user,
        'booking-online',
        `ACC pesanan ${target.id} (${target.namaPemesan})`
      );
      if (!ok) {
        return {
          ok: false,
          bookings,
          message: 'Stok kamar sudah penuh (0 kamar), pesanan tidak dapat dikonfirmasi.'
        };
      }
    } else if (prevStatus === this.STATUS.CONFIRMED && newStatus !== this.STATUS.CONFIRMED) {
      this._adjustKosStock(
        target.kosId,
        1,
        user,
        'pembatalan',
        `Pembatalan pesanan ${target.id}${alasanBatal ? `: ${alasanBatal}` : ''}`
      );
    }

    const nowIso = new Date().toISOString();
    const updated = bookings.map((b) => {
      if (b.id !== bookingId) return b;
      const history = Array.isArray(b.riwayatStatus) ? [...b.riwayatStatus] : [];
      history.push({
        status: newStatus,
        waktu: nowIso,
        oleh: user.nama
      });
      return {
        ...b,
        status: newStatus,
        riwayatStatus: history,
        dikonfirmasiOleh: newStatus === this.STATUS.CONFIRMED ? user.nama : b.dikonfirmasiOleh,
        dikonfirmasiPada: newStatus === this.STATUS.CONFIRMED ? nowIso : b.dikonfirmasiPada,
        alasanBatal: newStatus === this.STATUS.CANCELLED ? (String(alasanBatal || '').trim() || b.alasanBatal || null) : null
      };
    });

    AppStorage.set(AppStorage.KEYS.BOOKINGS, updated);
    return { ok: true, bookings: updated };
  }
};
