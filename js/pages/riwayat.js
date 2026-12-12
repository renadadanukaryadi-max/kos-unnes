/**
 * Logika halaman Riwayat Pemesanan (riwayat.html).
 * Wajib login dan hanya menampilkan pesanan milik user yang sedang masuk.
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('riwayat');

  const listEl = document.getElementById('riwayatList');
  const currentUser = AuthModule.getCurrentUser();

  if (!currentUser) {
    listEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i data-lucide="lock" width="26" height="26" aria-hidden="true"></i>
        </div>
        <h3>Masuk untuk melihat riwayat Anda</h3>
        <p>Riwayat pemesanan bersifat pribadi dan hanya ditampilkan untuk akun Anda sendiri.</p>
        <a href="login.html?redirect=riwayat" class="btn btn-primary btn-sm">Masuk Akun</a>
      </div>
    `;
    KosUtils.refreshIcons();
    return;
  }

  function getBookingBadgeClass(status) {
    if (status === BookingModule.STATUS.CONFIRMED) return 'badge-available';
    if (status === BookingModule.STATUS.CANCELLED) return 'badge-full';
    return 'badge-limited';
  }

  function renderTimeline(b) {
    const isPending = b.status === BookingModule.STATUS.PENDING;
    const isConfirmed = b.status === BookingModule.STATUS.CONFIRMED;
    const isCancelled = b.status === BookingModule.STATUS.CANCELLED;

    const finalLabel = isConfirmed ? 'Dikonfirmasi' : isCancelled ? 'Dibatalkan' : 'ACC Admin';
    const finalStyle = isConfirmed
      ? 'color:#115e59; font-weight:700;'
      : isCancelled
      ? 'color:var(--danger); font-weight:700;'
      : 'color:var(--text-muted);';

    return `
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:10px; font-size:0.78rem;">
        <span style="color:var(--blue); font-weight:600;">&#10003; Dikirim</span>
        <span style="color:var(--border-strong);">&rarr;</span>
        <span style="${isPending ? 'color:#7c5200; font-weight:700;' : 'color:var(--blue); font-weight:600;'}">
          ${isPending ? '&#9679;' : '&#10003;'} Menunggu ACC Admin
        </span>
        <span style="color:var(--border-strong);">&rarr;</span>
        <span style="${finalStyle}">${isConfirmed ? '&#10003; ' : isCancelled ? '&#10005; ' : ''}${finalLabel}</span>
      </div>
    `;
  }

  function renderHistory() {
    const bookings =
      currentUser.role === 'admin'
        ? BookingModule.getAll()
        : BookingModule.getByUser(currentUser.id);

    if (bookings.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <i data-lucide="clipboard-list" width="26" height="26" aria-hidden="true"></i>
          </div>
          <h3>Belum ada riwayat pemesanan</h3>
          <p>Pilih kos yang Anda inginkan dan lakukan pemesanan untuk melihat statusnya di sini.</p>
          <a href="cari-kos.html" class="btn btn-primary btn-sm">Cari Kos Sekarang</a>
        </div>
      `;
      KosUtils.refreshIcons();
      return;
    }

    const adminWa = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.ADMIN_WA) || '6281200001001';

    listEl.innerHTML = bookings
      .map((b) => {
        const canCancel =
          b.status === BookingModule.STATUS.PENDING &&
          (currentUser.role === 'admin' || b.userId === currentUser.id);
        const waLink = KosUtils.buildWaLink(adminWa, BookingModule.buildAdminWaMessage(b));
        return `
          <article class="history-card">
            <img src="${KosUtils.escapeHTML(b.fotoKos || 'assets/images/kos/kos-1.svg')}" alt="${KosUtils.escapeHTML(b.namaKos)}" class="history-card-thumb">

            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:4px;">
                <span style="font-size:0.8rem; color:var(--text-muted); font-weight:600;">${KosUtils.escapeHTML(b.id)}</span>
                <span class="badge ${getBookingBadgeClass(b.status)}">${KosUtils.escapeHTML(b.status)}</span>
              </div>
              <h2 style="font-size:1.15rem; margin-bottom:2px;">${KosUtils.escapeHTML(b.namaKos)}</h2>
              <div style="font-size:0.86rem; color:var(--text-secondary);">Pemesan: ${KosUtils.escapeHTML(b.namaPemesan)}</div>

              <div class="history-meta-grid">
                <div class="history-meta-item">
                  <span>Tanggal Pemesanan</span>
                  <strong>${KosUtils.escapeHTML(b.tanggalPemesanan)}</strong>
                </div>
                <div class="history-meta-item">
                  <span>Tanggal Mulai Sewa</span>
                  <strong>${KosUtils.escapeHTML(b.tanggalMulai)} (${b.durasi} bln)</strong>
                </div>
                <div class="history-meta-item">
                  <span>Total Estimasi Biaya</span>
                  <strong>${KosUtils.formatRupiah(b.totalBiaya)}</strong>
                </div>
              </div>

              ${renderTimeline(b)}
              ${
                b.alasanBatal
                  ? `<div style="font-size:0.8rem; color:var(--danger); margin-top:6px;">Alasan batal: ${KosUtils.escapeHTML(b.alasanBatal)}</div>`
                  : ''
              }
            </div>

            <div class="history-card-actions">
              <a href="detail-kos.html?id=${encodeURIComponent(b.kosId)}" class="btn btn-outline-primary btn-sm">Lihat Detail Kos</a>
              ${
                b.status === BookingModule.STATUS.PENDING
                  ? `<a href="${KosUtils.escapeHTML(waLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm">
                       Hubungi Admin via WA
                     </a>`
                  : ''
              }
              <a href="chat.html?kos=${encodeURIComponent(b.kosId)}" class="btn btn-outline btn-sm">Chat Admin</a>
              ${
                canCancel
                  ? `<button type="button" class="btn btn-outline btn-sm js-cancel-booking" data-booking-id="${KosUtils.escapeHTML(b.id)}" style="color:var(--danger); border-color:#fecaca;">
                       Batalkan Pesanan
                     </button>`
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');

    KosUtils.refreshIcons();
  }

  listEl.addEventListener('click', async (e) => {
    const cancelBtn = e.target.closest('.js-cancel-booking');
    if (!cancelBtn) return;
    const bookingId = cancelBtn.getAttribute('data-booking-id');
    const confirmed = await KosUtils.confirmModal({
      title: 'Batalkan Pesanan?',
      message: `Pesanan ${bookingId} akan dibatalkan dan tidak dapat dikembalikan.`,
      confirmText: 'Ya, Batalkan',
      cancelText: 'Kembali',
      variant: 'danger',
      icon: 'alert-triangle'
    });
    if (!confirmed) return;
    const res = BookingModule.updateStatus(
      bookingId,
      BookingModule.STATUS.CANCELLED,
      currentUser,
      'Dibatalkan oleh pemesan'
    );
    if (res.ok) {
      KosUtils.showToast('Pesanan berhasil dibatalkan.');
    } else {
      KosUtils.showToast(res.message || 'Gagal membatalkan pesanan.', true);
    }
    renderHistory();
  });

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.BOOKINGS) {
        renderHistory();
      }
    });
  }

  renderHistory();
});
