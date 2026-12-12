/**
 * Logika halaman Admin Inbox Chat (admin/chat.html).
 * 2 akun admin berbagi satu inbox; nama admin pengirim ditampilkan di setiap balasan.
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModule.requireRole(['admin'], '../login.html?redirect=admin')) return;

  NavbarModule.renderAdminSidebar('chat');
  const currentAdmin = AuthModule.getCurrentUser();

  const layoutEl = document.getElementById('adminChatLayout');
  const searchInput = document.getElementById('chatThreadSearch');
  const threadListEl = document.getElementById('chatThreadList');
  const activeTitle = document.getElementById('activeThreadTitle');
  const activeSubtitle = document.getElementById('activeThreadSubtitle');
  const activeWaBtn = document.getElementById('activeThreadWaBtn');
  const backBtn = document.getElementById('adminChatBackBtn');
  const messagesEl = document.getElementById('adminChatMessages');
  const form = document.getElementById('adminChatForm');
  const inputEl = document.getElementById('adminChatInput');
  const sendBtn = document.getElementById('adminChatSendBtn');
  const charCount = document.getElementById('adminChatCharCount');
  const messageSearchInput = document.getElementById('adminChatMessageSearch');

  let activeThreadId = null;

  function formatTimeShort(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateLabel(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function updateComposerState() {
    const val = inputEl.value;
    charCount.textContent = `${val.length} / 1000`;
    sendBtn.disabled = !val.trim() || !activeThreadId;
  }

  function renderThreads() {
    const q = (searchInput.value || '').trim().toLowerCase();
    const threads = ChatModule.getThreads().filter(
      (t) =>
        !q ||
        String(t.userNama || '').toLowerCase().includes(q) ||
        String(t.kosNama || '').toLowerCase().includes(q)
    );

    if (threads.length === 0) {
      threadListEl.innerHTML = `
        <div style="padding:24px 16px; text-align:center; color:var(--text-muted); font-size:0.86rem;">
          Belum ada percakapan dari mahasiswa.
        </div>
      `;
      return;
    }

    threadListEl.innerHTML = threads
      .map((t) => {
        const lastMsg = ChatModule.getLastMessage(t.id);
        const preview = lastMsg ? lastMsg.text : 'Belum ada pesan';
        const unread = Number(t.unreadAdmin) || 0;
        const isActive = t.id === activeThreadId;
        return `
          <button type="button" class="chat-thread-item ${isActive ? 'active' : ''}" data-thread-id="${KosUtils.escapeHTML(t.id)}">
            <div class="chat-thread-top">
              <span class="chat-thread-name">${KosUtils.escapeHTML(t.userNama)}</span>
              <span class="chat-thread-time">${KosUtils.escapeHTML(formatTimeShort(t.updatedAt))}</span>
            </div>
            <div class="chat-thread-preview">${KosUtils.escapeHTML(preview)}</div>
            <div class="chat-thread-bottom">
              <span style="font-size:0.74rem; color:var(--blue);">${t.kosNama ? KosUtils.escapeHTML(t.kosNama) : ''}</span>
              ${unread > 0 ? `<span class="nav-badge">${unread}</span>` : ''}
            </div>
          </button>
        `;
      })
      .join('');
  }

  function renderActiveConversation() {
    if (!activeThreadId) {
      form.style.display = 'none';
      activeWaBtn.style.display = 'none';
      return;
    }

    const thread = ChatModule.getThreadById(activeThreadId);
    if (!thread) {
      activeThreadId = null;
      form.style.display = 'none';
      activeWaBtn.style.display = 'none';
      return;
    }

    activeTitle.textContent = thread.userNama;
    activeSubtitle.textContent = thread.kosNama
      ? `Konteks kos: ${thread.kosNama}`
      : 'Percakapan umum';

    if (thread.userWhatsapp) {
      activeWaBtn.href = KosUtils.buildWaLink(
        thread.userWhatsapp,
        `Halo ${thread.userNama}, kami dari Admin KosUNNES menindaklanjuti chat Anda.`
      );
      activeWaBtn.style.display = 'inline-flex';
    } else {
      activeWaBtn.style.display = 'none';
    }

    form.style.display = 'flex';
    const allMessages = ChatModule.getMessages(thread.id, currentAdmin);
    const query = (messageSearchInput?.value || '').trim().toLocaleLowerCase('id-ID');
    const msgs = query
      ? allMessages.filter((message) => String(message.text || '').toLocaleLowerCase('id-ID').includes(query))
      : allMessages;

    if (query && msgs.length === 0) {
      messagesEl.innerHTML = '<div class="chat-search-empty"><strong>Pesan tidak ditemukan</strong><span>Coba kata kunci lain atau hapus pencarian.</span></div>';
      ChatModule.markRead(thread.id, 'admin');
      ChatModule.updateBadges();
      updateComposerState();
      return;
    }

    let lastDate = '';
    messagesEl.innerHTML = msgs
      .map((m, idx) => {
        const dateLabel = formatDateLabel(m.createdAt);
        const divider =
          dateLabel && dateLabel !== lastDate
            ? `<div class="chat-date-divider"><span>${KosUtils.escapeHTML(dateLabel)}</span></div>`
            : '';
        lastDate = dateLabel;

        const rowClass =
          m.senderRole === 'system'
            ? 'system'
            : m.senderRole === 'admin'
            ? 'me'
            : 'other';

        const senderLabel =
          m.senderRole === 'system'
            ? ''
            : m.senderRole === 'admin'
            ? `${KosUtils.escapeHTML(m.senderNama || 'Admin')} (Admin)`
            : KosUtils.escapeHTML(m.senderNama || thread.userNama);

        const isLastMsg = m.id === allMessages[allMessages.length - 1]?.id;
        const statusHtml =
          m.senderRole === 'admin' && isLastMsg
            ? thread.unreadUser === 0
              ? '<span class="chat-status-read">&middot; Dibuka mahasiswa</span>'
              : '<span>&middot; Tersimpan di perangkat ini</span>'
            : '';

        return `
          ${divider}
          <div class="chat-bubble-row ${rowClass}">
            ${senderLabel ? `<span class="chat-sender-label">${senderLabel}</span>` : ''}
            <div class="chat-bubble">${ChatModule.formatSafeMessageText(m.text)}</div>
            <span class="chat-time">${KosUtils.escapeHTML(formatTimeShort(m.createdAt))} ${statusHtml}</span>
          </div>
        `;
      })
      .join('');

    messagesEl.scrollTo({
      top: messagesEl.scrollHeight,
      behavior: !KosUtils.prefersReducedMotion() ? 'smooth' : 'auto'
    });
    ChatModule.markRead(thread.id, 'admin');
    ChatModule.updateBadges();
    updateComposerState();
  }

  threadListEl.addEventListener('click', (e) => {
    const item = e.target.closest('[data-thread-id]');
    if (!item) return;
    activeThreadId = item.getAttribute('data-thread-id');
    if (messageSearchInput) messageSearchInput.value = '';
    layoutEl.classList.add('show-conversation');
    renderActiveConversation();
    renderThreads();
    inputEl.focus();
  });

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      layoutEl.classList.remove('show-conversation');
    });
  }

  searchInput.addEventListener('input', renderThreads);
  if (messageSearchInput) {
    messageSearchInput.addEventListener('input', () => {
      if (activeThreadId) renderActiveConversation();
    });
  }

  function sendReply() {
    if (!activeThreadId || !inputEl.value.trim()) return;
    const res = ChatModule.send(activeThreadId, inputEl.value, currentAdmin);
    if (!res.ok) {
      KosUtils.showToast(res.message || 'Gagal mengirim balasan.', true);
      return;
    }
    inputEl.value = '';
    updateComposerState();
    renderActiveConversation();
    renderThreads();
  }

  inputEl.addEventListener('input', updateComposerState);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendReply();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendReply();
  });

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.CHAT_MESSAGES || key === AppStorage.KEYS.CHAT_THREADS) {
        renderThreads();
        if (activeThreadId) renderActiveConversation();
        ChatModule.updateBadges();
      }
    });
  }

  renderThreads();
  ChatModule.updateBadges();
  KosUtils.refreshIcons();
});
