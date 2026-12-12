/**
 * Logika halaman Pencarian Kos (cari-kos.html) — sinkronisasi URL & filter mobile collapsible.
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('cari');

  const grid = document.getElementById('cariKosGrid');
  const countEl = document.getElementById('resultsCount');
  const keywordInput = document.getElementById('searchKeyword');
  const lokasiSelect = document.getElementById('filterLokasi');
  const tipeSelect = document.getElementById('filterTipe');
  const minHargaInput = document.getElementById('filterMinHarga');
  const maxHargaInput = document.getElementById('filterMaxHarga');
  const jarakSelect = document.getElementById('filterJarak');
  const tersediaCheckbox = document.getElementById('filterTersedia');
  const fasilitasCheckboxes = document.querySelectorAll('#filterFasilitasList input[type="checkbox"]');
  const sortSelect = document.getElementById('sortKos');
  const resetBtn = document.getElementById('resetFilterBtn');

  const filterPanel = document.getElementById('filterPanel');
  const mobileFilterToggle = document.getElementById('mobileFilterToggle');
  const activeFilterBadge = document.getElementById('activeFilterCount');

  // Baca seluruh parameter URL agar bisa dibagikan atau dikembalikan lewat tombol Back
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('q')) keywordInput.value = urlParams.get('q');
  if (urlParams.has('lokasi')) lokasiSelect.value = urlParams.get('lokasi');
  if (urlParams.has('tipe')) tipeSelect.value = urlParams.get('tipe');
  if (urlParams.has('minHarga')) minHargaInput.value = urlParams.get('minHarga');
  if (urlParams.has('maxHarga')) maxHargaInput.value = urlParams.get('maxHarga');
  if (urlParams.has('jarak')) jarakSelect.value = urlParams.get('jarak');
  if (urlParams.get('tersedia') === '1') tersediaCheckbox.checked = true;
  if (urlParams.has('sort')) sortSelect.value = urlParams.get('sort');
  if (urlParams.has('fasilitas')) {
    const selectedFromUrl = urlParams.get('fasilitas').split(',').map((s) => s.trim());
    fasilitasCheckboxes.forEach((cb) => {
      cb.checked = selectedFromUrl.includes(cb.value);
    });
  }

  function getSelectedFasilitas() {
    return Array.from(fasilitasCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);
  }

  function syncUrlParams(criteria) {
    const params = new URLSearchParams();
    if (criteria.keyword.trim()) params.set('q', criteria.keyword.trim());
    if (criteria.lokasi) params.set('lokasi', criteria.lokasi);
    if (criteria.tipe) params.set('tipe', criteria.tipe);
    if (criteria.minHarga > 0) params.set('minHarga', String(criteria.minHarga));
    if (criteria.maxHarga > 0) params.set('maxHarga', String(criteria.maxHarga));
    if (criteria.maxJarak > 0) params.set('jarak', String(criteria.maxJarak));
    if (criteria.hanyaTersedia) params.set('tersedia', '1');
    if (criteria.fasilitas.length > 0) params.set('fasilitas', criteria.fasilitas.join(','));
    if (criteria.sortBy && criteria.sortBy !== 'default') params.set('sort', criteria.sortBy);

    const qs = params.toString();
    const targetUrl = qs ? `cari-kos.html?${qs}` : 'cari-kos.html';
    window.history.replaceState({}, '', targetUrl);
  }

  function updateActiveFilterBadge(criteria) {
    let count = 0;
    if (criteria.keyword.trim()) count += 1;
    if (criteria.lokasi) count += 1;
    if (criteria.tipe) count += 1;
    if (criteria.minHarga > 0 || criteria.maxHarga > 0) count += 1;
    if (criteria.maxJarak > 0) count += 1;
    if (criteria.hanyaTersedia) count += 1;
    count += criteria.fasilitas.length;

    if (activeFilterBadge) {
      activeFilterBadge.textContent = count;
      activeFilterBadge.style.display = count > 0 ? 'inline-flex' : 'none';
    }
  }

  function applyAndRender() {
    const allKos = AppStorage.getKosList();
    const criteria = {
      keyword: keywordInput.value,
      lokasi: lokasiSelect.value,
      tipe: tipeSelect.value,
      minHarga: Number(minHargaInput.value) || 0,
      maxHarga: Number(maxHargaInput.value) || 0,
      maxJarak: Number(jarakSelect.value) || 0,
      hanyaTersedia: tersediaCheckbox.checked,
      fasilitas: getSelectedFasilitas(),
      sortBy: sortSelect.value
    };

    syncUrlParams(criteria);
    updateActiveFilterBadge(criteria);

    const filtered = FilterModule.apply(allKos, criteria);
    countEl.innerHTML = `Menampilkan <strong>${filtered.length}</strong> kos ditemukan`;

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">
            <i data-lucide="search-x" width="26" height="26" aria-hidden="true"></i>
          </div>
          <h3>Kos tidak ditemukan</h3>
          <p>Tidak ada kos yang sesuai dengan kombinasi filter Anda. Coba ubah atau reset filter.</p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyResetBtn">Reset Filter</button>
        </div>
      `;
      const emptyReset = document.getElementById('emptyResetBtn');
      if (emptyReset) emptyReset.addEventListener('click', resetFilters);
    } else {
      grid.innerHTML = filtered.map((k) => KosUtils.renderKosCard(k)).join('');
      const cards = grid.querySelectorAll('.kos-card');
      cards.forEach((card, idx) => {
        card.classList.add('kos-card-animate');
        card.style.animationDelay = `${Math.min(idx, 5) * 45}ms`;
      });
    }

    KosUtils.refreshIcons();
  }

  function resetFilters() {
    keywordInput.value = '';
    lokasiSelect.value = '';
    tipeSelect.value = '';
    minHargaInput.value = '';
    maxHargaInput.value = '';
    jarakSelect.value = '';
    tersediaCheckbox.checked = false;
    fasilitasCheckboxes.forEach((cb) => {
      cb.checked = false;
    });
    sortSelect.value = 'default';
    applyAndRender();
    KosUtils.showToast('Semua filter pencarian telah direset.', false, 'info');
  }

  if (mobileFilterToggle && filterPanel) {
    mobileFilterToggle.addEventListener('click', () => {
      const isOpen = filterPanel.classList.toggle('mobile-open');
      mobileFilterToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  const controls = [
    keywordInput,
    lokasiSelect,
    tipeSelect,
    minHargaInput,
    maxHargaInput,
    jarakSelect,
    tersediaCheckbox,
    sortSelect,
    ...fasilitasCheckboxes
  ];

  controls.forEach((el) => {
    el.addEventListener('input', applyAndRender);
    el.addEventListener('change', applyAndRender);
  });

  resetBtn.addEventListener('click', resetFilters);
  KosUtils.bindFavoriteButtons(grid);

  applyAndRender();

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.KOS || key === AppStorage.KEYS.FAVORITES) {
        applyAndRender();
      }
    });
  }
});
