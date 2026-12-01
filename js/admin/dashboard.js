/**
 * Logika halaman Dashboard Admin (admin/dashboard.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModule.requireAdmin()) return;

  NavbarModule.renderAdminSidebar('dashboard');

  const statsGrid = document.getElementById('adminStatsGrid');
  const recentBookingsBody = document.getElementById('recentBookingsBody');
  const overviewKosBody = document.getElementById('overviewKosBody');

  const kosList = AppStorage.getKosList();
  const bookings = BookingModule.getAll();

  const totalKos = kosList.length;
  const totalKamar = kosList.reduce((acc, k) => acc + (Number(k.kamarTersedia) || 0), 0);
  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter(
    (b) => b.status === BookingModule.STATUS.PENDING
  ).length;

  statsGrid.innerHTML = `
    <div class="stat-card">
      <div class="stat-icon stat-icon-green"><i data-lucide="building-2" width="24" height="24" aria-hidden="true"></i></div>
      <div>
        <div class="stat-value">${totalKos}</div>
        <div class="stat-label">Total Kos Terdaftar</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon stat-icon-blue"><i data-lucide="door-open" width="24" height="24" aria-hidden="true"></i></div>
      <div>
        <div class="stat-value">${totalKamar}</div>
        <div class="stat-label">Kamar Tersedia</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon stat-icon-amber"><i data-lucide="clipboard-list" width="24" height="24" aria-hidden="true"></i></div>
      <div>
        <div class="stat-value">${totalBookings}</div>
        <div class="stat-label">Total Pemesanan</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon stat-icon-red"><i data-lucide="clock" width="24" height="24" aria-hidden="true"></i></div>
      <div>
        <div class="stat-value">${pendingBookings}</div>
        <div class="stat-label">Menunggu Konfirmasi</div>
      </div>
    </div>
  `;

  if (bookings.length === 0) {
    recentBookingsBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center; color: var(--text-muted); padding: 24px;">
          Belum ada data pemesanan simulasi.
        </td>
      </tr>
    `;
  } else {
    recentBookingsBody.innerHTML = bookings
      .slice(0, 5)
      .map((b) => {
        const badgeClass =
          b.status === BookingModule.STATUS.CONFIRMED
            ? 'badge-available'
            : b.status === BookingModule.STATUS.CANCELLED
            ? 'badge-full'
            : 'badge-limited';
        return `
          <tr>
            <td><strong>${KosUtils.escapeHTML(b.id)}</strong></td>
            <td>${KosUtils.escapeHTML(b.namaKos)}</td>
            <td>${KosUtils.escapeHTML(b.namaPemesan)}</td>
            <td>${KosUtils.escapeHTML(b.tanggalMulai)} (${b.durasi} bln)</td>
            <td>${KosUtils.formatRupiah(b.totalBiaya)}</td>
            <td><span class="badge ${badgeClass}">${KosUtils.escapeHTML(b.status)}</span></td>
          </tr>
        `;
      })
      .join('');
  }

  overviewKosBody.innerHTML = kosList
    .slice(0, 6)
    .map((k) => {
      const thumb = KosUtils.resolveAssetPath(k.foto, true);
      return `
        <tr>
          <td>
            <div class="admin-kos-cell">
              <img src="${KosUtils.escapeHTML(thumb)}" alt="${KosUtils.escapeHTML(k.nama)}" class="admin-kos-thumb">
              <strong>${KosUtils.escapeHTML(k.nama)}</strong>
            </div>
          </td>
          <td>${KosUtils.escapeHTML(k.lokasi)}</td>
          <td><span class="badge ${KosUtils.getTipeBadgeClass(k.tipe)}">${KosUtils.escapeHTML(k.tipe)}</span></td>
          <td>${KosUtils.formatRupiah(k.harga)}</td>
          <td>
            <span class="badge ${KosUtils.getStatusBadgeClass(k.statusKamar)}">
              ${k.kamarTersedia > 0 ? `${KosUtils.escapeHTML(k.statusKamar)} (${k.kamarTersedia})` : 'Penuh'}
            </span>
          </td>
        </tr>
      `;
    })
    .join('');

  KosUtils.refreshIcons();
});
