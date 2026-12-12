/**
 * Logika halaman Admin Kelola Pemesanan (admin/kelola-pemesanan.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModule.requireRole(['admin'], '../login.html?redirect=admin')) return;

  NavbarModule.renderAdminSidebar('kelola-pemesanan');
  const currentAdmin = AuthModule.getCurrentUser();

  const tableBody = document.getElementById('kelolaPemesananBody');
  const countTitle = document.getElementById('bookingCountTitle');
  const statusFilter = document.getElementById('filterBookingStatus');
  const searchInput = document.getElementById('searchBookingInput');
  const sortSelect = document.getElementById('sortBookingBy');

  function getStatusBadgeClass(status) {
    if (status === BookingModule.STATUS.CONFIRMED) return 'badge-available';
    if (status === BookingModule.STATUS.CANCELLED) return 'badge-full';
    return 'badge-limited';
  }

  function renderTable() {
    const allBookings = BookingModule.getAll();
    const kosMap = new Map(AppStorage.getKosList().map((k) => [k.id, k]));
    const filterVal = statusFilter.value;
    const q = (searchInput ? searchInput.value : '').trim().toLowerCase();

    // Hitung jumlah pending per kos untuk peringatan overbooking
    const pendingByKos = {};
    allBookings.forEach((b) => {
      if (b.status === BookingModule.STATUS.PENDING) {
        pendingByKos[b.kosId] = (pendingByKos[b.kosId] || 0) + 1;
      }
    });

    const filtered = allBookings.filter((b) => {
      if (filterVal && b.status !== filterVal) return false;
      if (
        q &&
        !String(b.id || '').toLowerCase().includes(q) &&
        !String(b.namaPemesan || '').toLowerCase().includes(q) &&
        !String(b.namaKos || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const bookingTime = (booking) => {
      const value = Date.parse(booking.createdAt || '');
      return Number.isFinite(value) ? value : 0;
    };
    const sortBy = sortSelect.value;
    filtered.sort((a, b) => {
      if (sortBy === 'oldest') return bookingTime(a) - bookingTime(b);
      if (sortBy === 'amount-desc') return (Number(b.totalBiaya) || 0) - (Number(a.totalBiaya) || 0);
      if (sortBy === 'amount-asc') return (Number(a.totalBiaya) || 0) - (Number(b.totalBiaya) || 0);
      if (sortBy === 'name-asc') return String(a.namaPemesan || '').localeCompare(String(b.namaPemesan || ''), 'id');
      return bookingTime(b) - bookingTime(a);
    });

    countTitle.textContent = `Daftar Pemesanan (${filtered.length})`;

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; color: var(--text-muted); padding: 28px;">
            Belum ada pemesanan yang sesuai filter.
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = filtered
      .map((b) => {
        const badgeClass = getStatusBadgeClass(b.status);
        const safeId = KosUtils.escapeHTML(b.id);
        const kosObj = kosMap.get(b.kosId);
        const sisaKamar = kosObj ? Number(kosObj.kamarTersedia) || 0 : 0;
        const pendingCount = pendingByKos[b.kosId] || 0;
        const overWarn =
          b.status === BookingModule.STATUS.PENDING && pendingCount > sisaKamar
            ? `<div style="font-size:0.75rem; color:var(--danger); margin-top:4px;"><strong>Peringatan:</strong> ${pendingCount} pending, sisa ${sisaKamar} kamar</div>`
            : '';

        const waMsg = `Halo ${b.namaPemesan}, kami dari Admin KosUNNES menindaklanjuti pesanan ${b.id} untuk ${b.namaKos} (mulai ${b.tanggalMulai}, ${b.durasi} bulan).`;
        const waLink = KosUtils.buildWaLink(b.whatsapp, waMsg);

        let actionsHtml = '';
        if (b.status === BookingModule.STATUS.PENDING) {
          actionsHtml = `
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <a href="${KosUtils.escapeHTML(waLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">
                WA Pemesan
              </a>
              <button type="button" class="btn btn-primary btn-sm js-acc-booking" data-booking-id="${safeId}">
                ACC / Konfirmasi
              </button>
              <button type="button" class="btn btn-danger-outline btn-sm js-reject-booking" data-booking-id="${safeId}">
                Tolak / Batalkan
              </button>
            </div>
          `;
        } else if (b.status === BookingModule.STATUS.CONFIRMED) {
          actionsHtml = `
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <a href="${KosUtils.escapeHTML(waLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">
                WA Pemesan
              </a>
              <button type="button" class="btn btn-danger-outline btn-sm js-reject-booking" data-booking-id="${safeId}">
                Batalkan
              </button>
            </div>
          `;
        } else {
          actionsHtml = b.alasanBatal
            ? `<div style="font-size:0.78rem; color:var(--text-secondary);">Alasan: ${KosUtils.escapeHTML(b.alasanBatal)}</div>`
            : '<span style="font-size:0.78rem; color:var(--text-muted);">-</span>';
        }

        const confirmedMeta =
          b.status === BookingModule.STATUS.CONFIRMED && b.dikonfirmasiOleh
            ? `<div style="font-size:0.74rem; color:var(--text-muted);">ACC oleh: ${KosUtils.escapeHTML(b.dikonfirmasiOleh)}</div>`
            : '';

        return `
          <tr>
            <td>
              <strong>${safeId}</strong>
              <div style="font-size:0.78rem; color:var(--text-muted);">${KosUtils.escapeHTML(b.tanggalPemesanan)}</div>
            </td>
            <td>
              <strong>${KosUtils.escapeHTML(b.namaKos)}</strong>
              <div style="font-size:0.78rem; color:var(--text-muted);">${KosUtils.escapeHTML(b.lokasiKos || 'Gunungpati')} &middot; sisa ${sisaKamar}</div>
              ${overWarn}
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
                ${confirmedMeta}
                ${actionsHtml}
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    KosUtils.refreshIcons();
  }

  statusFilter.addEventListener('change', renderTable);
  sortSelect.addEventListener('change', renderTable);
  if (searchInput) searchInput.addEventListener('input', renderTable);

  tableBody.addEventListener('click', async (e) => {
    const accBtn = e.target.closest('.js-acc-booking');
    if (accBtn) {
      const bookingId = accBtn.getAttribute('data-booking-id');
      const confirmed = await KosUtils.confirmModal({
        title: 'Konfirmasi (ACC) Pesanan?',
        message: `Pesanan ${bookingId} akan dikonfirmasi dan stok kamar tersedia akan dikurangi 1.`,
        confirmText: 'Ya, ACC Pesanan',
        cancelText: 'Batal',
        variant: 'primary',
        icon: 'check-circle'
      });
      if (!confirmed) return;
      const res = BookingModule.updateStatus(bookingId, BookingModule.STATUS.CONFIRMED, currentAdmin);
      if (!res.ok) {
        KosUtils.showToast(res.message || 'Gagal mengonfirmasi pesanan.', true);
        renderTable();
        return;
      }
      KosUtils.showToast(`Pesanan ${bookingId} dikonfirmasi (ACC). Stok kamar dikurangi 1.`);
      renderTable();
      return;
    }

    const rejectBtn = e.target.closest('.js-reject-booking');
    if (rejectBtn) {
      const bookingId = rejectBtn.getAttribute('data-booking-id');
      const reason = await KosUtils.promptModal({
        title: 'Batalkan / Tolak Pesanan',
        message: `Masukkan alasan pembatalan untuk pesanan ${bookingId} (opsional):`,
        placeholder: 'Mis. Kamar sudah penuh atau pemesan membatalkan',
        confirmText: 'Batalkan Pesanan',
        cancelText: 'Kembali'
      });
      if (reason === null) return;
      const res = BookingModule.updateStatus(
        bookingId,
        BookingModule.STATUS.CANCELLED,
        currentAdmin,
        reason
      );
      if (!res.ok) {
        KosUtils.showToast(res.message || 'Gagal membatalkan pesanan.', true);
        renderTable();
        return;
      }
      KosUtils.showToast(`Pesanan ${bookingId} dibatalkan.`);
      renderTable();
    }
  });

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.BOOKINGS || key === AppStorage.KEYS.KOS) {
        renderTable();
      }
    });
  }

  renderTable();
  KosUtils.refreshIcons();
});
