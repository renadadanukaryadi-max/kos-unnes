/**
 * Logika halaman Riwayat Pemesanan (riwayat.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('riwayat');

  const listEl = document.getElementById('riwayatList');

  function getBookingBadgeClass(status) {
    if (status === BookingModule.STATUS.CONFIRMED) return 'badge-available';
    if (status === BookingModule.STATUS.CANCELLED) return 'badge-full';
    return 'badge-limited';
  }

  function renderHistory() {
    const bookings = BookingModule.getAll();

    if (bookings.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <i data-lucide="clipboard-list" width="26" height="26" aria-hidden="true"></i>
          </div>
          <h3>Belum ada riwayat pemesanan</h3>
          <p>Pilih kos yang Anda inginkan dan lakukan simulasi pemesanan untuk melihat riwayatnya di sini.</p>
          <a href="cari-kos.html" class="btn btn-primary btn-sm">Cari Kos Sekarang</a>
        </div>
      `;
      KosUtils.refreshIcons();
      return;
    }

    listEl.innerHTML = bookings
      .map((b) => {
        const canCancel = b.status === BookingModule.STATUS.PENDING;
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
            </div>

            <div class="history-card-actions">
              <a href="detail-kos.html?id=${encodeURIComponent(b.kosId)}" class="btn btn-outline-primary btn-sm">Lihat Detail Kos</a>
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

  listEl.addEventListener('click', (e) => {
    const cancelBtn = e.target.closest('.js-cancel-booking');
    if (!cancelBtn) return;
    const bookingId = cancelBtn.getAttribute('data-booking-id');
    const res = BookingModule.updateStatus(bookingId, BookingModule.STATUS.CANCELLED);
    if (res.ok) {
      KosUtils.showToast('Simulasi pesanan berhasil dibatalkan.');
    }
    renderHistory();
  });

  renderHistory();
});
