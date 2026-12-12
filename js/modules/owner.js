/**
 * Modul pengelolaan akun Pemilik Kos, relasi kos.ownerId, pembaruan ketersediaan kamar,
 * dan riwayat log perubahan kamar (kosunnes_room_logs).
 */
const OwnerModule = {
  /**
   * Menghasilkan kata sandi acak sepanjang 10 karakter.
   */
  generatePassword(length = 10) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let result = '';
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const arr = new Uint32Array(length);
      window.crypto.getRandomValues(arr);
      for (let i = 0; i < length; i += 1) {
        result += chars[arr[i] % chars.length];
      }
      return result;
    }
    for (let i = 0; i < length; i += 1) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
    return result;
  },

  /**
   * Mengambil seluruh akun berole 'pemilik'.
   */
  listOwners() {
    return AuthModule.getUsers().filter((u) => u.role === 'pemilik');
  },

  getOwnerById(ownerId) {
    if (!ownerId) return null;
    return this.listOwners().find((u) => u.id === ownerId) || null;
  },

  /**
   * Mengambil daftar kos milik ownerId tertentu.
   */
  getKosByOwner(ownerId) {
    if (!ownerId) return [];
    return AppStorage.getKosList().filter((k) => k.ownerId === ownerId);
  },

  /**
   * Mengecek hak admin dari actor.
   */
  _isAdminActor(actor) {
    return Boolean(actor && actor.role === 'admin');
  },

  /**
   * Membuat akun pemilik kos baru dan menghubungkan kosIds (melalui kos.ownerId).
   */
  createOwner({ nama, email, whatsapp, password, kosIds = [] }, actor) {
    if (!this._isAdminActor(actor)) {
      return { ok: false, message: 'Hanya Admin yang dapat membuat akun pemilik.' };
    }

    const cleanNama = String(nama || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanWa = String(whatsapp || '').trim();

    if (!cleanNama) return { ok: false, message: 'Nama pemilik wajib diisi.' };
    if (!AuthModule.isValidEmail(cleanEmail)) {
      return { ok: false, message: 'Format email pemilik tidak valid.' };
    }
    if (!KosUtils.validateWhatsApp(cleanWa)) {
      return { ok: false, message: 'Format nomor WhatsApp tidak valid (gunakan 08xx atau +628xx).' };
    }
    if (!password || String(password).length < 6) {
      return { ok: false, message: 'Password minimal terdiri dari 6 karakter.' };
    }
    if (AuthModule.isEmailTaken(cleanEmail)) {
      return { ok: false, message: 'Email sudah terdaftar pada akun lain.' };
    }

    const owner = {
      id: `own-${Date.now()}`,
      role: 'pemilik',
      nama: cleanNama,
      email: cleanEmail,
      whatsapp: cleanWa,
      passwordHash: AuthModule.hashPassword(cleanEmail, password),
      aktif: true,
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
      createdBy: actor.id
    };

    const users = AuthModule.getUsers();
    AppStorage.set(AppStorage.KEYS.USERS, [...users, owner]);

    if (Array.isArray(kosIds) && kosIds.length > 0) {
      this._assignKosList(owner, kosIds);
    }

    return { ok: true, owner, initialPassword: password };
  },

  /**
   * Memperbarui data pemilik (nama, whatsapp, kosIds).
   */
  updateOwner(ownerId, { nama, whatsapp, kosIds }, actor) {
    if (!this._isAdminActor(actor)) {
      return { ok: false, message: 'Hanya Admin yang dapat mengubah data pemilik.' };
    }

    const users = AuthModule.getUsers();
    const target = users.find((u) => u.id === ownerId && u.role === 'pemilik');
    if (!target) return { ok: false, message: 'Akun pemilik tidak ditemukan.' };

    const cleanNama = nama !== undefined ? String(nama).trim() : target.nama;
    const cleanWa = whatsapp !== undefined ? String(whatsapp).trim() : target.whatsapp;

    if (!cleanNama) return { ok: false, message: 'Nama pemilik wajib diisi.' };
    if (!KosUtils.validateWhatsApp(cleanWa)) {
      return { ok: false, message: 'Format nomor WhatsApp tidak valid.' };
    }

    const updatedOwner = { ...target, nama: cleanNama, whatsapp: cleanWa };
    AppStorage.set(
      AppStorage.KEYS.USERS,
      users.map((u) => (u.id === ownerId ? updatedOwner : u))
    );

    if (Array.isArray(kosIds)) {
      this._assignKosList(updatedOwner, kosIds);
    } else {
      // Sinkronkan nama & telepon pemilik pada kos yang sudah terkait
      const kosList = AppStorage.getKosList().map((k) =>
        k.ownerId === ownerId
          ? { ...k, pemilik: { nama: updatedOwner.nama, telepon: updatedOwner.whatsapp } }
          : k
      );
      AppStorage.set(AppStorage.KEYS.KOS, kosList);
    }

    return { ok: true, owner: updatedOwner };
  },

  /**
   * Mengatur relasi kos.ownerId berdasarkan daftar kosIds terpilih untuk pemilik.
   */
  _assignKosList(owner, kosIds) {
    const selectedSet = new Set(kosIds);
    const kosList = AppStorage.getKosList().map((k) => {
      if (selectedSet.has(k.id)) {
        return {
          ...k,
          ownerId: owner.id,
          pemilik: {
            nama: owner.nama,
            telepon: owner.whatsapp
          }
        };
      }
      if (k.ownerId === owner.id && !selectedSet.has(k.id)) {
        return { ...k, ownerId: null };
      }
      return k;
    });
    AppStorage.set(AppStorage.KEYS.KOS, kosList);
  },

  setActive(ownerId, isActive, actor) {
    if (!this._isAdminActor(actor)) {
      return { ok: false, message: 'Hanya Admin yang dapat mengubah status akun pemilik.' };
    }
    const users = AuthModule.getUsers();
    const target = users.find((u) => u.id === ownerId && u.role === 'pemilik');
    if (!target) return { ok: false, message: 'Akun pemilik tidak ditemukan.' };

    const updated = users.map((u) =>
      u.id === ownerId ? { ...u, aktif: Boolean(isActive) } : u
    );
    AppStorage.set(AppStorage.KEYS.USERS, updated);
    return { ok: true };
  },

  resetPassword(ownerId, newPassword, actor) {
    if (!this._isAdminActor(actor)) {
      return { ok: false, message: 'Hanya Admin yang dapat mereset password pemilik.' };
    }
    if (!newPassword || String(newPassword).length < 6) {
      return { ok: false, message: 'Password baru minimal terdiri dari 6 karakter.' };
    }
    const users = AuthModule.getUsers();
    const target = users.find((u) => u.id === ownerId && u.role === 'pemilik');
    if (!target) return { ok: false, message: 'Akun pemilik tidak ditemukan.' };

    const updated = users.map((u) =>
      u.id === ownerId
        ? {
            ...u,
            passwordHash: AuthModule.hashPassword(u.email, newPassword),
            mustChangePassword: true
          }
        : u
    );
    AppStorage.set(AppStorage.KEYS.USERS, updated);
    return { ok: true, owner: target, newPassword };
  },

  deleteOwner(ownerId, actor) {
    if (!this._isAdminActor(actor)) {
      return { ok: false, message: 'Hanya Admin yang dapat menghapus akun pemilik.' };
    }
    const users = AuthModule.getUsers();
    const target = users.find((u) => u.id === ownerId && u.role === 'pemilik');
    if (!target) return { ok: false, message: 'Akun pemilik tidak ditemukan.' };

    // Lepas ownerId pada seluruh kos yang terkait
    const kosList = AppStorage.getKosList().map((k) =>
      k.ownerId === ownerId ? { ...k, ownerId: null } : k
    );
    AppStorage.set(AppStorage.KEYS.KOS, kosList);

    const remainingUsers = users.filter((u) => u.id !== ownerId);
    AppStorage.set(AppStorage.KEYS.USERS, remainingUsers);
    return { ok: true };
  },

  /**
   * Mengambil seluruh log perubahan kamar, opsional difilter berdasarkan kosId atau daftar kosIds.
   */
  getRoomLogs({ kosId = null, kosIds = null } = {}) {
    const logs = AppStorage.get(AppStorage.KEYS.ROOM_LOGS, []);
    if (!Array.isArray(logs)) return [];
    if (kosId) return logs.filter((l) => l.kosId === kosId);
    if (Array.isArray(kosIds)) {
      const idSet = new Set(kosIds);
      return logs.filter((l) => idSet.has(l.kosId));
    }
    return logs;
  },

  /**
   * Mencatat satu entri log perubahan kamar (dibatasi maksimal APP_CONFIG.ROOM_LOG_MAX entri).
   */
  addRoomLog({ kosId, namaKos, actor, dari, ke, alasan = 'koreksi', catatan = '' }) {
    const maxLogs =
      (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.ROOM_LOG_MAX) || 300;
    const logs = this.getRoomLogs();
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
    const nextLogs = [entry, ...logs].slice(0, maxLogs);
    AppStorage.set(AppStorage.KEYS.ROOM_LOGS, nextLogs);
    return entry;
  },

  /**
   * Mengubah ketersediaan kamar dengan otorisasi ketat pada level modul.
   * Pemilik hanya boleh mengubah kos dengan ownerId === actor.id; admin boleh semua.
   */
  updateAvailability(kosId, { kamarTersedia, delta, alasan = 'offline', catatan = '' }, actor) {
    if (!actor || !['admin', 'pemilik'].includes(actor.role)) {
      return { ok: false, message: 'Anda tidak memiliki izin untuk mengubah ketersediaan kamar.' };
    }

    // Baca data terbaru dari storage agar tidak saling menimpa antar tab
    const kosList = AppStorage.getKosList();
    const target = kosList.find((k) => k.id === kosId);
    if (!target) {
      return { ok: false, message: 'Data kos tidak ditemukan.' };
    }

    if (actor.role === 'pemilik' && target.ownerId !== actor.id) {
      return { ok: false, message: 'Ditolak: Anda hanya dapat mengubah kamar pada kos milik Anda sendiri.' };
    }

    const dari = Number(target.kamarTersedia) || 0;
    const totalKamar = Number(target.totalKamar) || Math.max(dari, 5);

    let nextValue;
    if (delta !== undefined && delta !== null) {
      nextValue = dari + Number(delta);
    } else {
      nextValue = Number(kamarTersedia);
    }

    if (!Number.isFinite(nextValue)) {
      return { ok: false, message: 'Jumlah kamar tidak valid.' };
    }
    nextValue = Math.floor(nextValue);

    if (nextValue < 0) {
      return { ok: false, message: 'Jumlah kamar tersedia tidak boleh kurang dari 0.' };
    }
    if (nextValue > totalKamar) {
      return {
        ok: false,
        message: `Jumlah kamar tersedia tidak boleh melebihi kapasitas total (${totalKamar} kamar).`
      };
    }

    const statusKamar = KosUtils.deriveRoomStatus(nextValue);
    const updatedList = kosList.map((k) =>
      k.id === kosId
        ? { ...k, kamarTersedia: nextValue, statusKamar, totalKamar }
        : k
    );
    AppStorage.set(AppStorage.KEYS.KOS, updatedList);

    const log = this.addRoomLog({
      kosId: target.id,
      namaKos: target.nama,
      actor,
      dari,
      ke: nextValue,
      alasan,
      catatan
    });

    return {
      ok: true,
      kos: { ...target, kamarTersedia: nextValue, statusKamar, totalKamar },
      log
    };
  }
};
