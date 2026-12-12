/**
 * Logika halaman Dashboard Pemilik Kos (pemilik/dashboard.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModule.requireRole(['pemilik'], '../login.html?redirect=pemilik')) return;

  NavbarModule.renderOwnerSidebar('dashboard');
  const currentOwner = AuthModule.getCurrentUser();

  const greetingEl = document.getElementById('ownerGreeting');
  const statsGrid = document.getElementById('ownerStatsGrid');
  const bookingsBody = document.getElementById('ownerBookingsBody');
  const logsBody = document.getElementById('ownerLogsBody');

  if (greetingEl) {
    greetingEl.textContent = `Halo, ${currentOwner.nama}`;
  }

  function formatDateTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return KosUtils.escapeHTML(iso);
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function getBookingBadge(status) {
    if (status === BookingModule.STATUS.CONFIRMED) return 'badge-available';
    if (status === BookingModule.STATUS.CANCELLED) return 'badge-full';
    return 'badge-limited';
  }

  function render() {
    const ownedKos = OwnerModule.getKosByOwner(currentOwner.id);
    const ownedIds = ownedKos.map((k) => k.id);
    const ownedIdSet = new Set(ownedIds);

    const totalTersedia = ownedKos.reduce((sum, k) => sum + (Number(k.kamarTersedia) || 0), 0);
    const totalKapasitas = ownedKos.reduce((sum, k) => sum + (Number(k.totalKamar) || 5), 0);

    const allBookings = BookingModule.getAll().filter((b) => ownedIdSet.has(b.kosId));
    const pendingCount = allBookings.filter((b) => b.status === BookingModule.STATUS.PENDING).length;
    const confirmedCount = allBookings.filter((b) => b.status === BookingModule.STATUS.CONFIRMED).length;

    statsGrid.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon stat-icon-green"><i data-lucide="building-2" width="24" height="24" aria-hidden="true"></i></div>
        <div>
          <div class="stat-value" data-count-to="${ownedKos.length}">${ownedKos.length}</div>
          <div class="stat-label">Kos Dikelola</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-blue"><i data-lucide="door-open" width="24" height="24" aria-hidden="true"></i></div>
        <div>
          <div class="stat-value" data-count-to="${totalTersedia}" data-count-suffix=" / ${totalKapasitas}">${totalTersedia} / ${totalKapasitas}</div>
          <div class="stat-label">Kamar Tersedia / Total</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-amber"><i data-lucide="clock" width="24" height="24" aria-hidden="true"></i></div>
        <div>
          <div class="stat-value" data-count-to="${pendingCount}">${pendingCount}</div>
          <div class="stat-label">Pesanan Menunggu ACC</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-green"><i data-lucide="check-circle-2" width="24" height="24" aria-hidden="true"></i></div>
        <div>
          <div class="stat-value" data-count-to="${confirmedCount}">${confirmedCount}</div>
          <div class="stat-label">Pesanan Dikonfirmasi</div>
        </div>
      </div>
    `;

    if (allBookings.length === 0) {
      bookingsBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; color:var(--text-muted); padding:24px;">
            Belum ada pesanan online untuk kos Anda.
          </td>
        </tr>
      `;
    } else {
      bookingsBody.innerHTML = allBookings
        .slice(0, 10)
        .map(
          (b) => `
            <tr>
              <td><strong>${KosUtils.escapeHTML(b.namaKos)}</strong></td>
              <td>${KosUtils.escapeHTML(b.namaPemesan)}</td>
              <td>${KosUtils.escapeHTML(b.tanggalMulai)}</td>
              <td>${Number(b.durasi) || 1} bulan</td>
              <td><span class="badge ${getBookingBadge(b.status)}">${KosUtils.escapeHTML(b.status)}</span></td>
            </tr>
          `
        )
        .join('');
    }

    const recentLogs = OwnerModule.getRoomLogs({ kosIds: ownedIds }).slice(0, 5);
    if (recentLogs.length === 0) {
      logsBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; color:var(--text-muted); padding:24px;">
            Belum ada riwayat perubahan kamar.
          </td>
        </tr>
      `;
    } else {
      logsBody.innerHTML = recentLogs
        .map(
          (l) => `
            <tr>
              <td>${formatDateTime(l.waktu)}</td>
              <td><strong>${KosUtils.escapeHTML(l.namaKos)}</strong></td>
              <td><strong>${Number(l.dari)} &rarr; ${Number(l.ke)}</strong></td>
              <td>
                <span class="facility-chip">${KosUtils.escapeHTML(l.alasan)}</span>
                ${l.catatan ? `<div style="font-size:0.8rem; color:var(--text-secondary); margin-top:4px;">${KosUtils.escapeHTML(l.catatan)}</div>` : ''}
              </td>
              <td>${KosUtils.escapeHTML(l.oleh?.nama || '-')} <small style="color:var(--text-muted);">(${KosUtils.escapeHTML(l.oleh?.role || '-')})</small></td>
            </tr>
          `
        )
        .join('');
    }

    KosUtils.refreshIcons();
    KosUtils.animateCounters(statsGrid);
  }

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (
        key === AppStorage.KEYS.KOS ||
        key === AppStorage.KEYS.BOOKINGS ||
        key === AppStorage.KEYS.ROOM_LOGS
      ) {
        render();
      }
    });
  }

  render();
});
