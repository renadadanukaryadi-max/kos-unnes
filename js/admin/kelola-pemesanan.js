/**
 * Logika halaman Admin Kelola Pemesanan (admin/kelola-pemesanan.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModule.requireAdmin()) return;

  NavbarModule.renderAdminSidebar('kelola-pemesanan');

  const tableBody = document.getElementById('kelolaPemesananBody');
  const countTitle = document.getElementById('bookingCountTitle');
  const statusFilter = document.getElementById('filterBookingStatus');

  function getStatusBadgeClass(status) {
    if (status === BookingModule.STATUS.CONFIRMED) return 'badge-available';
    if (status === BookingModule.STATUS.CANCELLED) return 'badge-full';
    return 'badge-limited';
  }

  function renderTable() {
    const allBookings = BookingModule.getAll();
    const filterVal = statusFilter.value;
    const filtered = allBookings.filter(
      (b) => !filterVal || b.status === filterVal
    );

    countTitle.textContent = `Daftar Pemesanan (${filtered.length})`;

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; color: var(--text-muted); padding: 28px;">
            Belum ada pemesanan yang sesuai filter. Lakukan simulasi pemesanan dari halaman utama untuk melihat data masuk.
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = filtered
      .map((b) => {
        const badgeClass = getStatusBadgeClass(b.status);
        const safeId = KosUtils.escapeHTML(b.id);
        return `
          <tr>
            <td>
              <strong>${safeId}</strong>
              <div style="font-size:0.78rem; color:var(--text-muted);">${KosUtils.escapeHTML(b.tanggalPemesanan)}</div>
            </td>
            <td>
              <strong>${KosUtils.escapeHTML(b.namaKos)}</strong>
              <div style="font-size:0.78rem; color:var(--text-muted);">${KosUtils.escapeHTML(b.lokasiKos || 'Gunungpati')}</div>
            </td>
            <td>
              <div><strong>${KosUtils.escapeHTML(b.namaPemesan)}</strong></div>
              <div style="font-size:0.78rem; color:var(--text-secondary);">${KosUtils.escapeHTML(b.whatsapp)} &middot; ${KosUtils.escapeHTML(b.email)}</div>
            </td>
            <td>${KosUtils.escapeHTML(b.tanggalMulai)} (${b.durasi} bln)</td>
            <td><strong>${KosUtils.formatRupiah(b.totalBiaya)}</strong></td>
            <td>
              <div style="display:flex; flex-direction:column; gap:6px;">
                <span class="badge ${badgeClass}" style="width:fit-content;">${KosUtils.escapeHTML(b.status)}</span>
                <select class="form-select js-booking-status-select" data-booking-id="${safeId}" aria-label="Ubah status pesanan ${safeId}" style="padding:6px 8px; min-width:170px;">
                  <option value="${BookingModule.STATUS.PENDING}" ${b.status === BookingModule.STATUS.PENDING ? 'selected' : ''}>Menunggu Konfirmasi</option>
                  <option value="${BookingModule.STATUS.CONFIRMED}" ${b.status === BookingModule.STATUS.CONFIRMED ? 'selected' : ''}>Dikonfirmasi</option>
                  <option value="${BookingModule.STATUS.CANCELLED}" ${b.status === BookingModule.STATUS.CANCELLED ? 'selected' : ''}>Dibatalkan</option>
                </select>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    KosUtils.refreshIcons();
  }

  statusFilter.addEventListener('change', renderTable);

  tableBody.addEventListener('change', (e) => {
    const sel = e.target.closest('.js-booking-status-select');
    if (!sel) return;
    const bookingId = sel.getAttribute('data-booking-id');
    const res = BookingModule.updateStatus(bookingId, sel.value);
    if (!res.ok) {
      KosUtils.showToast(res.message || 'Gagal memperbarui status pesanan.', true);
      renderTable();
      return;
    }
    KosUtils.showToast(`Status pesanan ${bookingId} diubah menjadi "${sel.value}".`);
    renderTable();
  });

  renderTable();
  KosUtils.refreshIcons();
});
