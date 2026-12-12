/**
 * Logika halaman Chat Mahasiswa dengan Admin (chat.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('chat');

  const container = document.getElementById('chatPageContainer');
  const params = new URLSearchParams(window.location.search);
  const kosParam = params.get('kos');
  const currentUser = AuthModule.getCurrentUser();

  if (!currentUser) {
    const loginParams = new URLSearchParams({ redirect: 'chat' });
    if (kosParam) loginParams.set('kos', kosParam);
    container.innerHTML = `
      <div class="empty-state" style="margin: 24px 0;">
        <div class="empty-state-icon"><i data-lucide="lock" width="26" height="26" aria-hidden="true"></i></div>
        <h3>Masuk untuk mulai chat dengan Admin</h3>
        <p>Gunakan akun mahasiswa untuk bertanya seputar ketersediaan kamar, fasilitas, atau pesanan Anda.</p>
        <a href="login.html?${loginParams.toString()}" class="btn btn-primary btn-sm">Masuk Akun</a>
      </div>
    `;
    KosUtils.refreshIcons();
    return;
  }

  if (currentUser.role === 'admin') {
    window.location.replace('admin/chat.html');
    return;
  }

  if (currentUser.role !== 'student') {
    container.innerHTML = `
      <div class="empty-state" style="margin: 24px 0;">
        <div class="empty-state-icon"><i data-lucide="message-square-off" width="26" height="26" aria-hidden="true"></i></div>
        <h3>Fitur chat khusus mahasiswa &amp; admin</h3>
        <p>Akun pemilik kos dapat menghubungi admin melalui WhatsApp.</p>
        <a href="pemilik/dashboard.html" class="btn btn-primary btn-sm">Kembali ke Panel Pemilik</a>
      </div>
    `;
    KosUtils.refreshIcons();
    return;
  }

  const contextChip = document.getElementById('chatContextChip');
  const messagesEl = document.getElementById('chatMessages');
  const form = document.getElementById('chatComposerForm');
  const inputEl = document.getElementById('chatInput');
  const sendBtn = document.getElementById('chatSendBtn');
  const charCount = document.getElementById('chatCharCount');
  const waFallbackBtn = document.getElementById('chatWaFallbackBtn');

  const thread = ChatModule.getOrCreateThread(currentUser, kosParam);
  const adminWa = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.ADMIN_WA) || '6281200001001';
  const kosObj = kosParam ? AppStorage.getKosList().find((k) => k.id === kosParam) : null;

  if (waFallbackBtn) {
    const waText = kosObj
      ? `Halo Admin KosUNNES, saya ingin bertanya tentang ${kosObj.nama} (${kosObj.lokasi}).`
      : 'Halo Admin KosUNNES, saya ingin bertanya seputar kos di sekitar UNNES.';
    waFallbackBtn.href = KosUtils.buildWaLink(adminWa, waText);
  }

  if (kosObj && contextChip) {
    contextChip.innerHTML = `
      <span>Menanyakan tentang: <strong>${KosUtils.escapeHTML(kosObj.nama)}</strong> (${KosUtils.escapeHTML(kosObj.lokasi)})</span>
      <a href="detail-kos.html?id=${encodeURIComponent(kosObj.id)}" class="text-primary" style="font-weight:600;">Lihat Detail Kos</a>
    `;
    contextChip.style.display = 'flex';
    if (!inputEl.value.trim()) {
      inputEl.value = `Halo Admin, apakah kamar di ${kosObj.nama} masih tersedia?`;
    }
  }

  function updateComposerState() {
    const val = inputEl.value;
    const len = val.length;
    charCount.textContent = `${len} / 1000`;
    sendBtn.disabled = !val.trim();
  }

  function formatTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateLabel(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function renderMessages() {
    if (!thread) return;
    const msgs = ChatModule.getMessages(thread.id, currentUser);
    let lastDate = '';
    const html = msgs
      .map((m) => {
        const dateLabel = formatDateLabel(m.createdAt);
        const divider =
          dateLabel && dateLabel !== lastDate
            ? `<div class="chat-date-divider"><span>${KosUtils.escapeHTML(dateLabel)}</span></div>`
            : '';
        lastDate = dateLabel;

        const rowClass =
          m.senderRole === 'system'
            ? 'system'
            : m.senderRole === 'student'
            ? 'me'
            : 'other';

        const senderLabel =
          m.senderRole === 'system'
            ? ''
            : m.senderRole === 'student'
            ? 'Anda'
            : `${KosUtils.escapeHTML(m.senderNama || 'Admin')} (Admin)`;

        return `
          ${divider}
          <div class="chat-bubble-row ${rowClass}">
            ${senderLabel ? `<span class="chat-sender-label">${senderLabel}</span>` : ''}
            <div class="chat-bubble">${ChatModule.formatSafeMessageText(m.text)}</div>
            <span class="chat-time">${KosUtils.escapeHTML(formatTime(m.createdAt))}</span>
          </div>
        `;
      })
      .join('');

    messagesEl.innerHTML = html;
    messagesEl.scrollTop = messagesEl.scrollHeight;
    ChatModule.markRead(thread.id, 'student');
    ChatModule.updateBadges();
  }

  function sendMessage() {
    const text = inputEl.value;
    if (!text.trim()) return;
    const res = ChatModule.send(thread.id, text, currentUser);
    if (!res.ok) {
      KosUtils.showToast(res.message || 'Gagal mengirim pesan.', true);
      return;
    }
    inputEl.value = '';
    updateComposerState();
    renderMessages();
  }

  inputEl.addEventListener('input', updateComposerState);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage();
  });

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.CHAT_MESSAGES || key === AppStorage.KEYS.CHAT_THREADS) {
        renderMessages();
      }
    });
  }

  // Polling cadangan ringan tiap 4 detik saat tab aktif
  setInterval(() => {
    if (!document.hidden) {
      renderMessages();
    }
  }, 4000);

  updateComposerState();
  renderMessages();
  KosUtils.refreshIcons();
});
