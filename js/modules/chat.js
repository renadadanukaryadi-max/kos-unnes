/**
 * Modul chat mahasiswa <-> admin (1 thread per mahasiswa).
 * Catatan: penyimpanan lokal di browser (real-time antar tab melalui AppSync).
 */
const ChatModule = {
  _maxLen() {
    return (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.CHAT_MAX_MESSAGE_LENGTH) || 1000;
  },

  _maxMessages() {
    return (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.CHAT_MAX_MESSAGES_PER_THREAD) || 200;
  },

  _getAllThreadsRaw() {
    const list = AppStorage.get(AppStorage.KEYS.CHAT_THREADS, []);
    return Array.isArray(list) ? list : [];
  },

  _getAllMessagesRaw() {
    const list = AppStorage.get(AppStorage.KEYS.CHAT_MESSAGES, []);
    return Array.isArray(list) ? list : [];
  },

  /**
   * Mengambil daftar seluruh thread (khusus admin), diurutkan updatedAt terbaru.
   */
  getThreads() {
    return this._getAllThreadsRaw().sort((a, b) =>
      String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
    );
  },

  getThreadById(threadId) {
    if (!threadId) return null;
    return this._getAllThreadsRaw().find((t) => t.id === threadId) || null;
  },

  /**
   * Mengambil atau membuat thread untuk mahasiswa. Jika ada kosId, perbarui konteks kos terakhir.
   */
  getOrCreateThread(user, kosId = null) {
    if (!user || user.role !== 'student') return null;

    const threads = this._getAllThreadsRaw();
    let thread = threads.find((t) => t.userId === user.id);
    const kos = kosId ? AppStorage.getKosList().find((k) => k.id === kosId) : null;
    const nowIso = new Date().toISOString();

    if (thread) {
      if (kos && (thread.kosId !== kos.id || thread.kosNama !== kos.nama)) {
        thread = { ...thread, kosId: kos.id, kosNama: kos.nama };
        AppStorage.set(
          AppStorage.KEYS.CHAT_THREADS,
          threads.map((t) => (t.id === thread.id ? thread : t))
        );
      }
      return thread;
    }

    const newThread = {
      id: `thr-${user.id}`,
      userId: user.id,
      userNama: user.nama,
      userWhatsapp: user.whatsapp || '',
      kosId: kos ? kos.id : null,
      kosNama: kos ? kos.nama : null,
      createdAt: nowIso,
      updatedAt: nowIso,
      unreadAdmin: 0,
      unreadUser: 0
    };

    AppStorage.set(AppStorage.KEYS.CHAT_THREADS, [newThread, ...threads]);

    // Pesan sambutan sistem sekali saja di thread baru (tidak dihitung sebagai balasan admin)
    const messages = this._getAllMessagesRaw();
    const welcome = {
      id: `msg-sys-${Date.now()}`,
      threadId: newThread.id,
      senderRole: 'system',
      senderId: 'system',
      senderNama: 'Sistem',
      text: 'Halo! Ada yang bisa kami bantu? Admin akan membalas secepatnya.',
      createdAt: nowIso
    };
    AppStorage.set(AppStorage.KEYS.CHAT_MESSAGES, [...messages, welcome]);

    return newThread;
  },

  /**
   * Mengambil seluruh pesan pada sebuah thread dengan validasi actor.
   */
  getMessages(threadId, actor = null) {
    if (!threadId) return [];
    const user = actor || (typeof AuthModule !== 'undefined' ? AuthModule.getCurrentUser() : null);
    const thread = this.getThreadById(threadId);
    if (!thread || !user) return [];

    if (user.role !== 'admin' && thread.userId !== user.id) {
      return [];
    }

    return this._getAllMessagesRaw()
      .filter((m) => m.threadId === threadId)
      .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  },

  getLastMessage(threadId) {
    const msgs = this._getAllMessagesRaw()
      .filter((m) => m.threadId === threadId)
      .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    return msgs.length > 0 ? msgs[msgs.length - 1] : null;
  },

  /**
   * Mengirim pesan ke thread dengan validasi otorisasi & panjang pesan.
   */
  send(threadId, text, actor) {
    if (!actor || !['student', 'admin'].includes(actor.role)) {
      return { ok: false, message: 'Anda tidak memiliki izin mengirim pesan.' };
    }

    const thread = this.getThreadById(threadId);
    if (!thread) {
      return { ok: false, message: 'Percakapan tidak ditemukan.' };
    }

    if (actor.role === 'student' && thread.userId !== actor.id) {
      return { ok: false, message: 'Ditolak: Anda hanya dapat mengirim pesan pada percakapan Anda sendiri.' };
    }

    const cleanedText = String(text || '').trim();
    if (!cleanedText) {
      return { ok: false, message: 'Pesan tidak boleh kosong.' };
    }

    const maxLen = this._maxLen();
    if (cleanedText.length > maxLen) {
      return { ok: false, message: `Pesan maksimal ${maxLen} karakter.` };
    }

    const nowIso = new Date().toISOString();
    const message = {
      id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      threadId: thread.id,
      senderRole: actor.role,
      senderId: actor.id,
      senderNama: actor.nama,
      text: cleanedText,
      createdAt: nowIso
    };

    const allMessages = [...this._getAllMessagesRaw(), message];
    const maxPerThread = this._maxMessages();
    const threadMsgs = allMessages.filter((m) => m.threadId === thread.id);
    let finalMessages = allMessages;

    if (threadMsgs.length > maxPerThread) {
      const keepIds = new Set(threadMsgs.slice(threadMsgs.length - maxPerThread).map((m) => m.id));
      finalMessages = allMessages.filter((m) => m.threadId !== thread.id || keepIds.has(m.id));
    }

    AppStorage.set(AppStorage.KEYS.CHAT_MESSAGES, finalMessages);

    const threads = this._getAllThreadsRaw().map((t) => {
      if (t.id !== thread.id) return t;
      return {
        ...t,
        updatedAt: nowIso,
        unreadAdmin: actor.role === 'student' ? (Number(t.unreadAdmin) || 0) + 1 : Number(t.unreadAdmin) || 0,
        unreadUser: actor.role === 'admin' ? (Number(t.unreadUser) || 0) + 1 : Number(t.unreadUser) || 0
      };
    });
    AppStorage.set(AppStorage.KEYS.CHAT_THREADS, threads);

    return { ok: true, message };
  },

  markRead(threadId, role) {
    if (!threadId || !['student', 'admin'].includes(role)) return;
    const threads = this._getAllThreadsRaw();
    let changed = false;
    const updated = threads.map((t) => {
      if (t.id !== threadId) return t;
      if (role === 'admin' && (Number(t.unreadAdmin) || 0) > 0) {
        changed = true;
        return { ...t, unreadAdmin: 0 };
      }
      if (role === 'student' && (Number(t.unreadUser) || 0) > 0) {
        changed = true;
        return { ...t, unreadUser: 0 };
      }
      return t;
    });
    if (changed) {
      AppStorage.set(AppStorage.KEYS.CHAT_THREADS, updated);
    }
  },

  getUnreadCountForUser(userId) {
    if (!userId) return 0;
    const thread = this._getAllThreadsRaw().find((t) => t.userId === userId);
    return thread ? Number(thread.unreadUser) || 0 : 0;
  },

  getUnreadCountForAdmin() {
    return this._getAllThreadsRaw().reduce((sum, t) => sum + (Number(t.unreadAdmin) || 0), 0);
  },

  /**
   * Merender teks pesan secara aman: escape HTML terlebih dahulu, lalu ubah URL http/https menjadi tautan aman.
   */
  formatSafeMessageText(rawText) {
    const escaped = KosUtils.escapeHTML(rawText);
    const linked = escaped.replace(
      /(https?:\/\/[^\s<>"']+)/g,
      (url) => `<a href="${url}" target="_blank" rel="noopener noreferrer" class="chat-link">${url}</a>`
    );
    return linked.replace(/\n/g, '<br>');
  },

  /**
   * Memperbarui badge unread chat di navbar mahasiswa & sidebar admin.
   */
  updateBadges() {
    const user = typeof AuthModule !== 'undefined' ? AuthModule.getCurrentUser() : null;
    const studentUnread = user && user.role === 'student' ? this.getUnreadCountForUser(user.id) : 0;
    document.querySelectorAll('.nav-chat-count').forEach((badge) => {
      badge.textContent = studentUnread;
      badge.style.display = studentUnread > 0 ? 'inline-flex' : 'none';
    });

    const adminUnread = this.getUnreadCountForAdmin();
    document.querySelectorAll('.nav-admin-chat-count').forEach((badge) => {
      badge.textContent = adminUnread;
      badge.style.display = adminUnread > 0 ? 'inline-flex' : 'none';
    });
  }
};
