/**
 * Logika halaman Admin Kelola Iklan Top 3 (admin/kelola-iklan.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModule.requireRole(['admin'], '../login.html?redirect=admin')) return;

  NavbarModule.renderAdminSidebar('kelola-iklan');
  const currentAdmin = AuthModule.getCurrentUser();

  const slotsGrid = document.getElementById('adSlotsGrid');
  const openAdFormBtn = document.getElementById('openAdFormBtn');
  const adFormCard = document.getElementById('adFormCard');
  const adFormTitle = document.getElementById('adFormTitle');
  const cancelAdFormBtn = document.getElementById('cancelAdFormBtn');
  const adFormError = document.getElementById('adFormError');
  const adFormWarning = document.getElementById('adFormWarning');
  const adForm = document.getElementById('adForm');

  const editIdInp = document.getElementById('adEditId');
  const kosSel = document.getElementById('adKosSelect');
  const slotSel = document.getElementById('adSlotSelect');
  const mulaiInp = document.getElementById('adMulai');
  const selesaiInp = document.getElementById('adSelesai');
  const biayaInp = document.getElementById('adBiaya');
  const metodeSel = document.getElementById('adMetode');
  const refInp = document.getElementById('adRef');
  const catatanInp = document.getElementById('adCatatan');

  const filterStatus = document.getElementById('adFilterStatus');
  const countTitle = document.getElementById('adCountTitle');
  const tableBody = document.getElementById('adTableBody');

  function getStatusBadge(status) {
    if (status === 'Aktif') return 'badge-available';
    if (status === 'Terjadwal') return 'badge-putra';
    if (status === 'Dihentikan') return 'badge-full';
    return 'badge-limited';
  }

  function showFormError(msg) {
    adFormError.textContent = msg;
    adFormError.style.display = 'block';
  }

  function clearMessages() {
    adFormError.style.display = 'none';
    adFormWarning.style.display = 'none';
  }

  function checkFullWarning() {
    const kos = AppStorage.getKosList().find((k) => k.id === kosSel.value);
    if (kos && (Number(kos.kamarTersedia) || 0) <= 0) {
      adFormWarning.textContent = `Peringatan: "${kos.nama}" saat ini sedang Penuh (0 kamar tersedia). Iklan tetap dapat dibuat, namun calon penyewa belum dapat memesan.`;
      adFormWarning.style.display = 'block';
    } else {
      adFormWarning.style.display = 'none';
    }
  }

  function populateKosSelect(selectedId = '') {
    const allKos = AppStorage.getKosList();
    kosSel.innerHTML = allKos
      .map(
        (k) =>
          `<option value="${KosUtils.escapeHTML(k.id)}" ${k.id === selectedId ? 'selected' : ''}>${KosUtils.escapeHTML(k.nama)} — ${KosUtils.escapeHTML(k.lokasi)} (${Number(k.kamarTersedia) > 0 ? `${k.kamarTersedia} kamar` : 'Penuh'})</option>`
      )
      .join('');
    checkFullWarning();
  }

  function openCreateForm({ slot = null, kosId = '' } = {}) {
    clearMessages();
    adForm.reset();
    editIdInp.value = '';
    adFormTitle.textContent = 'Tambah Iklan Top 3 Baru';
    const today = KosUtils.getLocalDateString(0);
    const defaultEnd = KosUtils.getLocalDateString(13);
    mulaiInp.value = today;
    selesaiInp.value = defaultEnd;
    biayaInp.value = '150000';
    populateKosSelect(kosId);

    const suggested = slot || AdModule.suggestAvailableSlot(today, defaultEnd);
    if (suggested) slotSel.value = String(suggested);

    adFormCard.style.display = 'block';
    adFormCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function openEditForm(ad) {
    clearMessages();
    adForm.reset();
    editIdInp.value = ad.id;
    adFormTitle.textContent = `Edit Iklan Slot #${ad.slot}`;
    populateKosSelect(ad.kosId);
    slotSel.value = String(ad.slot);
    mulaiInp.value = ad.tanggalMulai;
    selesaiInp.value = ad.tanggalSelesai;
    biayaInp.value = String(ad.biaya);
    metodeSel.value = ad.metodeBayar || 'WhatsApp';
    refInp.value = ad.refBayar || '';
    catatanInp.value = ad.catatan || '';
    adFormCard.style.display = 'block';
    adFormCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function renderSlots() {
    const activeAds = AdModule.getActive();
    const slotMap = new Map(activeAds.map((a) => [Number(a.slot), a]));
    const maxSlots = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.AD_MAX_SLOTS) || 3;

    let html = '';
    for (let s = 1; s <= maxSlots; s += 1) {
      const ad = slotMap.get(s);
      if (ad && ad.kos) {
        const sisa = AdModule.getDaysRemaining(ad);
        const thumb = KosUtils.resolveAssetPath(ad.kos.foto, true);
        html += `
          <div class="admin-card" style="margin-bottom:0; border-top: 3px solid var(--gold);">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
              <span class="badge badge-rank">#${s} Top Kos</span>
              <span class="badge badge-available">Aktif &middot; ${sisa} hari lagi</span>
            </div>
            <div style="display:flex; gap:12px; align-items:center; margin-bottom:12px;">
              <img src="${KosUtils.escapeHTML(thumb)}" alt="${KosUtils.escapeHTML(ad.kos.nama)}" style="width:72px; aspect-ratio:16/10; object-fit:cover; border-radius:var(--radius-sm); flex-shrink:0;">
              <div>
                <strong style="display:block;">${KosUtils.escapeHTML(ad.kos.nama)}</strong>
                <small style="color:var(--text-secondary);">${KosUtils.escapeHTML(ad.kos.lokasi)} &middot; ${KosUtils.formatRupiah(ad.biaya)}</small>
              </div>
            </div>
            <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:12px;">
              ${KosUtils.escapeHTML(ad.tanggalMulai)} s/d ${KosUtils.escapeHTML(ad.tanggalSelesai)}
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-outline-primary btn-sm js-extend-ad" data-id="${KosUtils.escapeHTML(ad.id)}" data-days="7">+7 hr</button>
              <button type="button" class="btn btn-danger-outline btn-sm js-stop-ad" data-id="${KosUtils.escapeHTML(ad.id)}">Hentikan</button>
            </div>
          </div>
        `;
      } else {
        html += `
          <div class="admin-card" style="margin-bottom:0; border: 1.5px dashed var(--border-strong); display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <span class="badge badge-limited" style="margin-bottom:10px;">Slot #${s} Kosong</span>
              <h3 style="font-size:1.02rem; margin-bottom:4px;">Slot tersedia</h3>
              <p style="font-size:0.86rem; color:var(--text-secondary); margin-bottom:14px;">
                Belum ada iklan aktif pada slot #${s} hari ini.
              </p>
            </div>
            <button type="button" class="btn btn-outline-primary btn-sm js-fill-slot" data-slot="${s}" style="width:fit-content;">
              <i data-lucide="plus" width="15" height="15" aria-hidden="true"></i> Tambah Iklan
            </button>
          </div>
        `;
      }
    }

    slotsGrid.innerHTML = html;
  }

  function renderTable() {
    const allAds = AdModule.listAll();
    const kosMap = new Map(AppStorage.getKosList().map((k) => [k.id, k]));
    const filterVal = filterStatus.value;

    const filtered = allAds
      .map((ad) => ({ ...ad, _status: AdModule.getStatus(ad), _kos: kosMap.get(ad.kosId) }))
      .filter((ad) => !filterVal || ad._status === filterVal);

    countTitle.textContent = `Riwayat Iklan (${filtered.length})`;

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; color:var(--text-muted); padding:28px;">
            Belum ada data iklan yang sesuai filter.
          </td>
        </tr>
      `;
      KosUtils.refreshIcons();
      return;
    }

    tableBody.innerHTML = filtered
      .map((ad) => {
        const safeId = KosUtils.escapeHTML(ad.id);
        const kosName = ad._kos ? ad._kos.nama : '(Kos sudah dihapus)';
        const kosLoc = ad._kos ? ad._kos.lokasi : '-';
        return `
          <tr>
            <td><span class="badge badge-rank">#${Number(ad.slot)}</span></td>
            <td>
              <strong>${KosUtils.escapeHTML(kosName)}</strong>
              <div style="font-size:0.78rem; color:var(--text-muted);">${KosUtils.escapeHTML(kosLoc)}</div>
            </td>
            <td>
              <div>${KosUtils.escapeHTML(ad.tanggalMulai)}</div>
              <div style="font-size:0.78rem; color:var(--text-muted);">s/d ${KosUtils.escapeHTML(ad.tanggalSelesai)}</div>
            </td>
            <td>
              <strong>${KosUtils.formatRupiah(ad.biaya)}</strong>
              <div style="font-size:0.78rem; color:var(--text-muted);">${KosUtils.escapeHTML(ad.metodeBayar || '-')}${ad.refBayar ? ` &middot; ${KosUtils.escapeHTML(ad.refBayar)}` : ''}</div>
            </td>
            <td><span class="badge ${getStatusBadge(ad._status)}">${KosUtils.escapeHTML(ad._status)}</span></td>
            <td>
              <div class="admin-actions-cell" style="flex-wrap:wrap;">
                <button type="button" class="btn btn-outline-primary btn-sm js-edit-ad" data-id="${safeId}">Edit</button>
                <button type="button" class="btn btn-outline btn-sm js-extend-ad" data-id="${safeId}" data-days="7">+7 hr</button>
                <button type="button" class="btn btn-outline btn-sm js-extend-ad" data-id="${safeId}" data-days="30">+30 hr</button>
                ${
                  !ad.dihentikan && (ad._status === 'Aktif' || ad._status === 'Terjadwal')
                    ? `<button type="button" class="btn btn-danger-outline btn-sm js-stop-ad" data-id="${safeId}">Hentikan</button>`
                    : ''
                }
                <button type="button" class="btn btn-danger-outline btn-sm js-delete-ad" data-id="${safeId}">Hapus</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    KosUtils.refreshIcons();
  }

  function renderAll() {
    renderSlots();
    renderTable();
  }

  openAdFormBtn.addEventListener('click', () => openCreateForm());
  cancelAdFormBtn.addEventListener('click', () => {
    adFormCard.style.display = 'none';
    clearMessages();
  });

  kosSel.addEventListener('change', checkFullWarning);

  document.querySelectorAll('.js-dur-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const days = Number(btn.getAttribute('data-days')) || 7;
      const start = mulaiInp.value || KosUtils.getLocalDateString(0);
      mulaiInp.value = start;
      const [y, m, d] = start.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      dt.setDate(dt.getDate() + Math.max(0, days - 1));
      const yyyy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const dd = String(dt.getDate()).padStart(2, '0');
      selesaiInp.value = `${yyyy}-${mm}-${dd}`;
    });
  });

  adForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearMessages();

    const payload = {
      kosId: kosSel.value,
      slot: Number(slotSel.value),
      tanggalMulai: mulaiInp.value,
      tanggalSelesai: selesaiInp.value,
      biaya: Number(biayaInp.value) || 0,
      metodeBayar: metodeSel.value,
      refBayar: refInp.value,
      catatan: catatanInp.value
    };

    const editingId = editIdInp.value.trim();
    const res = editingId
      ? AdModule.update(editingId, payload, currentAdmin)
      : AdModule.create(payload, currentAdmin);

    if (!res.ok) {
      showFormError(res.message);
      return;
    }

    adFormCard.style.display = 'none';
    KosUtils.showToast(editingId ? 'Iklan berhasil diperbarui.' : 'Iklan Top 3 berhasil ditambahkan.');
    if (res.warnings && res.warnings.length > 0) {
      KosUtils.showToast(res.warnings[0], true);
    }
    renderAll();
  });

  document.addEventListener('click', async (e) => {
    const fillBtn = e.target.closest('.js-fill-slot');
    if (fillBtn) {
      openCreateForm({ slot: Number(fillBtn.getAttribute('data-slot')) });
      return;
    }

    const editBtn = e.target.closest('.js-edit-ad');
    if (editBtn) {
      const ad = AdModule.listAll().find((a) => a.id === editBtn.getAttribute('data-id'));
      if (ad) openEditForm(ad);
      return;
    }

    const extendBtn = e.target.closest('.js-extend-ad');
    if (extendBtn) {
      const id = extendBtn.getAttribute('data-id');
      const days = Number(extendBtn.getAttribute('data-days')) || 7;
      const res = AdModule.extend(id, days, currentAdmin);
      if (!res.ok) {
        KosUtils.showToast(res.message, true);
        return;
      }
      KosUtils.showToast(`Iklan diperpanjang +${days} hari.`);
      renderAll();
      return;
    }

    const stopBtn = e.target.closest('.js-stop-ad');
    if (stopBtn) {
      const id = stopBtn.getAttribute('data-id');
      const ok = await KosUtils.confirmModal({
        title: 'Hentikan Iklan?',
        message: 'Iklan ini akan dihentikan sekarang dan slot akan kembali kosong di beranda.',
        confirmText: 'Ya, Hentikan',
        cancelText: 'Batal',
        variant: 'warning',
        icon: 'pause-circle'
      });
      if (!ok) return;
      const res = AdModule.stop(id, currentAdmin);
      if (!res.ok) {
        KosUtils.showToast(res.message, true);
        return;
      }
      KosUtils.showToast('Iklan dihentikan.');
      renderAll();
      return;
    }

    const delBtn = e.target.closest('.js-delete-ad');
    if (delBtn) {
      const id = delBtn.getAttribute('data-id');
      const ok = await KosUtils.confirmModal({
        title: 'Hapus Riwayat Iklan?',
        message: 'Riwayat iklan ini akan dihapus secara permanen.',
        confirmText: 'Ya, Hapus',
        cancelText: 'Batal',
        variant: 'danger',
        icon: 'trash-2'
      });
      if (!ok) return;
      AdModule.remove(id, currentAdmin);
      KosUtils.showToast('Iklan berhasil dihapus.');
      renderAll();
    }
  });

  filterStatus.addEventListener('change', renderTable);

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.ADS || key === AppStorage.KEYS.KOS) {
        renderAll();
      }
    });
  }

  // Dukungan link cepat dari Kelola Kos: kelola-iklan.html?kos=<id>
  const params = new URLSearchParams(window.location.search);
  const kosParam = params.get('kos');
  renderAll();
  if (kosParam) {
    openCreateForm({ kosId: kosParam });
  }
});
