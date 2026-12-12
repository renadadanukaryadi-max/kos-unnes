/**
 * Logika halaman Kelola Kamar Pemilik (pemilik/kelola-kamar.html).
 * Pemilik hanya dapat mengubah ketersediaan kamar pada kos miliknya sendiri.
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModule.requireRole(['pemilik'], '../login.html?redirect=pemilik')) return;

  NavbarModule.renderOwnerSidebar('kelola-kamar');
  const currentOwner = AuthModule.getCurrentUser();
  const listEl = document.getElementById('ownerKosList');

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

  function render() {
    const ownedKos = OwnerModule.getKosByOwner(currentOwner.id);

    if (ownedKos.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <i data-lucide="home" width="26" height="26" aria-hidden="true"></i>
          </div>
          <h3>Belum ada kos yang dihubungkan ke akun Anda</h3>
          <p>Silakan hubungi Admin KosUNNES agar kos Anda dihubungkan ke akun ini.</p>
        </div>
      `;
      KosUtils.refreshIcons();
      return;
    }

    listEl.innerHTML = ownedKos
      .map((k) => {
        const safeId = KosUtils.escapeHTML(k.id);
        const thumb = KosUtils.resolveAssetPath(k.foto, true);
        const status = KosUtils.deriveRoomStatus(k.kamarTersedia);
        const statusBadge = KosUtils.getStatusBadgeClass(status);
        const total = Number(k.totalKamar) || Math.max(Number(k.kamarTersedia) || 0, 5);
        const available = Number(k.kamarTersedia) || 0;
        const logs = OwnerModule.getRoomLogs({ kosId: k.id }).slice(0, 5);

        const logsHtml =
          logs.length > 0
            ? logs
                .map(
                  (l) => `
                    <tr>
                      <td>${formatDateTime(l.waktu)}</td>
                      <td><strong>${Number(l.dari)} &rarr; ${Number(l.ke)}</strong></td>
                      <td><span class="facility-chip">${KosUtils.escapeHTML(l.alasan)}</span></td>
                      <td>${KosUtils.escapeHTML(l.catatan || '-')}</td>
                      <td>${KosUtils.escapeHTML(l.oleh?.nama || '-')}</td>
                    </tr>
                  `
                )
                .join('')
            : `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:16px;">Belum ada riwayat perubahan untuk kos ini.</td></tr>`;

        return `
          <section class="admin-card" data-kos-card="${safeId}">
            <div style="display:flex; gap:18px; align-items:flex-start; flex-wrap:wrap; margin-bottom:20px;">
              <img src="${KosUtils.escapeHTML(thumb)}" alt="${KosUtils.escapeHTML(k.nama)}" style="width:140px; aspect-ratio:16/10; object-fit:cover; border-radius:var(--radius-md); flex-shrink:0;">
              <div style="flex:1; min-width:220px;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
                  <span class="badge ${statusBadge}">${KosUtils.escapeHTML(status)}</span>
                  <span class="badge ${KosUtils.getTipeBadgeClass(k.tipe)}">${KosUtils.escapeHTML(k.tipe)}</span>
                </div>
                <h2 style="font-size:1.3rem; margin-bottom:4px;">${KosUtils.escapeHTML(k.nama)}</h2>
                <div style="font-size:0.88rem; color:var(--text-secondary); margin-bottom:10px;">
                  ${KosUtils.escapeHTML(k.lokasi)}, Gunungpati &middot; ${KosUtils.formatRupiah(k.harga)}/bulan
                </div>
                <div style="font-family:var(--font-heading); font-size:1.35rem; font-weight:700; color:var(--deep-blue);">
                  ${available} <span style="font-size:0.95rem; font-weight:500; color:var(--text-secondary);">/ ${total} kamar tersedia</span>
                </div>
              </div>
            </div>

            <div style="background:var(--bg-body); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:16px; margin-bottom:18px;">
              <div class="admin-form-grid" style="margin-bottom:12px;">
                <div class="form-field" style="margin-bottom:0;">
                  <label for="alasan-${safeId}">Alasan Perubahan</label>
                  <select id="alasan-${safeId}" class="form-select js-alasan">
                    <option value="offline">Penyewa Offline (Langsung)</option>
                    <option value="koreksi">Koreksi Jumlah Kamar</option>
                  </select>
                </div>
                <div class="form-field" style="margin-bottom:0;">
                  <label for="catatan-${safeId}">Catatan (Opsional)</label>
                  <input type="text" id="catatan-${safeId}" class="form-control js-catatan" placeholder="Mis. Dipesan langsung mulai 1 Jan">
                </div>
              </div>

              <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                <button type="button" class="btn btn-outline btn-sm js-dec-room" data-kos-id="${safeId}" ${available <= 0 ? 'disabled' : ''}>
                  <i data-lucide="minus" width="15" height="15" aria-hidden="true"></i> Ada penyewa offline
                </button>
                <button type="button" class="btn btn-outline-primary btn-sm js-inc-room" data-kos-id="${safeId}" ${available >= total ? 'disabled' : ''}>
                  <i data-lucide="plus" width="15" height="15" aria-hidden="true"></i> Kamar kosong lagi
                </button>
                <div style="display:flex; align-items:center; gap:8px; margin-left:auto; flex-wrap:wrap;">
                  <label for="set-${safeId}" style="font-size:0.84rem; color:var(--text-secondary);">Set pasti:</label>
                  <input type="number" id="set-${safeId}" class="form-control js-set-input" min="0" max="${total}" value="${available}" style="width:76px; padding:6px 8px;">
                  <button type="button" class="btn btn-primary btn-sm js-save-room" data-kos-id="${safeId}">Simpan</button>
                </div>
              </div>
            </div>

            <div>
              <h3 style="font-size:0.96rem; margin-bottom:10px;">Riwayat Perubahan Kamar Kos Ini</h3>
              <div class="admin-table-wrap">
                <table class="admin-table" style="min-width:560px;">
                  <thead>
                    <tr>
                      <th>Waktu</th>
                      <th>Perubahan</th>
                      <th>Alasan</th>
                      <th>Catatan</th>
                      <th>Oleh</th>
                    </tr>
                  </thead>
                  <tbody>${logsHtml}</tbody>
                </table>
              </div>
            </div>
          </section>
        `;
      })
      .join('');

    KosUtils.refreshIcons();
  }

  listEl.addEventListener('click', async (e) => {
    const decBtn = e.target.closest('.js-dec-room');
    const incBtn = e.target.closest('.js-inc-room');
    const saveBtn = e.target.closest('.js-save-room');
    const trigger = decBtn || incBtn || saveBtn;
    if (!trigger) return;

    const kosId = trigger.getAttribute('data-kos-id');
    const card = trigger.closest('[data-kos-card]');
    const alasan = card ? card.querySelector('.js-alasan').value : 'offline';
    const catatan = card ? card.querySelector('.js-catatan').value : '';
    const kosName = card ? card.querySelector('h2')?.textContent || 'Kos' : 'Kos';

    let payload;
    let actionLabel = '';
    if (decBtn) {
      payload = { delta: -1, alasan: alasan || 'offline', catatan };
      actionLabel = `Kurangi 1 kamar tersedia untuk "${kosName}"?`;
    } else if (incBtn) {
      payload = { delta: 1, alasan: alasan || 'koreksi', catatan };
      actionLabel = `Tambah 1 kamar tersedia untuk "${kosName}"?`;
    } else {
      const inp = card.querySelector('.js-set-input');
      const targetVal = Number(inp.value);
      payload = { kamarTersedia: targetVal, alasan, catatan };
      actionLabel = `Simpan jumlah kamar tersedia "${kosName}" menjadi ${targetVal} kamar?`;
    }

    const confirmed = await KosUtils.confirmModal({
      title: 'Konfirmasi Pembaruan Kamar',
      message: `${actionLabel} Perubahan akan langsung tampil di halaman pencarian dan tercatat di riwayat.`,
      confirmText: 'Ya, Perbarui',
      cancelText: 'Batal',
      variant: 'primary',
      icon: 'bed-double'
    });
    if (!confirmed) return;

    const res = OwnerModule.updateAvailability(kosId, payload, currentOwner);
    if (!res.ok) {
      KosUtils.showToast(res.message || 'Gagal memperbarui jumlah kamar.', true);
      render();
      return;
    }

    KosUtils.showToast(
      `Ketersediaan "${res.kos.nama}" diperbarui menjadi ${res.kos.kamarTersedia} kamar (${res.kos.statusKamar}).`
    );
    render();
  });

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.KOS || key === AppStorage.KEYS.ROOM_LOGS) {
        render();
      }
    });
  }

  render();
});
