/**
 * Search page controller. Filter state, URL and UI are derived from the current kos store.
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
  const minPriceRange = document.getElementById('minPriceRange');
  const maxPriceRange = document.getElementById('maxPriceRange');
  const rangeControl = document.getElementById('priceRangeControl');
  const priceRangeLabel = document.getElementById('filterPriceRangeLabel');
  const jarakSelect = document.getElementById('filterJarak');
  const tersediaCheckbox = document.getElementById('filterTersedia');
  const fasilitasCheckboxes = document.querySelectorAll('#filterFasilitasList input[type="checkbox"]');
  const sortSelect = document.getElementById('sortKos');
  const resetBtn = document.getElementById('resetFilterBtn');
  const filterPanel = document.getElementById('filterPanel');
  const mobileFilterToggle = document.getElementById('mobileFilterToggle');
  const closeMobileFilter = document.getElementById('closeMobileFilter');
  const applyMobileFiltersBtn = document.getElementById('applyMobileFiltersBtn');
  const mobileFilterResultCount = document.getElementById('mobileFilterResultCount');
  const activeFilterBadge = document.getElementById('activeFilterCount');
  const activeFilterChips = document.getElementById('activeFilterChips');
  const locationQuickChips = document.getElementById('locationQuickChips');
  const compareBar = document.getElementById('compareSelectionBar');
  const compareCount = document.getElementById('compareSelectionCount');
  const openCompareBtn = document.getElementById('openCompareBtn');
  const clearCompareBtn = document.getElementById('clearCompareBtn');

  const selectedForCompare = new Set();
  let currentView = 'grid';
  let priceCeiling = 1500000;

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
    const picked = urlParams.get('fasilitas').split(',').map((value) => value.trim());
    fasilitasCheckboxes.forEach((checkbox) => { checkbox.checked = picked.includes(checkbox.value); });
  }

  function formatPrice(value) {
    return KosUtils.formatRupiah(Number(value) || 0);
  }

  function selectedFacilities() {
    return Array.from(fasilitasCheckboxes).filter((checkbox) => checkbox.checked).map((checkbox) => checkbox.value);
  }

  function initializePriceRange() {
    const prices = AppStorage.getKosList().map((kos) => Number(kos.harga) || 0);
    priceCeiling = Math.max(50000, Math.ceil(Math.max(0, ...prices) / 50000) * 50000);

    minPriceRange.min = '0';
    maxPriceRange.min = '50000';
    [minPriceRange, maxPriceRange].forEach((range) => {
      range.max = String(priceCeiling);
      range.step = '50000';
    });

    syncPriceRangesFromFields();
  }

  function syncPriceRangesFromFields(changedField = '') {
    let minimum = Math.max(0, Math.min(priceCeiling, Number(minHargaInput.value) || 0));
    let maximum = Number(maxHargaInput.value) > 0
      ? Math.max(0, Math.min(priceCeiling, Number(maxHargaInput.value)))
      : priceCeiling;

    if (minimum > maximum) {
      if (changedField === 'min') maximum = minimum;
      else minimum = maximum;
    }

    minHargaInput.value = minimum > 0 ? String(minimum) : '';
    maxHargaInput.value = maximum < priceCeiling ? String(maximum) : '';
    minPriceRange.value = String(minimum);
    maxPriceRange.value = String(maximum);
    updatePriceRangeLabel(minimum, maximum);
  }

  function updatePriceRangeLabel(minimum = Number(minPriceRange.value), maximum = Number(maxPriceRange.value)) {
    if (minimum <= 0 && maximum >= priceCeiling) {
      priceRangeLabel.textContent = 'Semua harga';
    } else {
      const minLabel = minimum > 0 ? formatPrice(minimum) : 'Tanpa minimum';
      const maxLabel = maximum >= priceCeiling ? 'Tanpa batas maksimum' : formatPrice(maximum);
      priceRangeLabel.textContent = minLabel + ' – ' + maxLabel;
    }

    rangeControl.style.setProperty('--range-start', (minimum / priceCeiling) * 100 + '%');
    rangeControl.style.setProperty('--range-end', (maximum / priceCeiling) * 100 + '%');
  }

  function criteria() {
    return {
      keyword: keywordInput.value,
      lokasi: lokasiSelect.value,
      tipe: tipeSelect.value,
      minHarga: Number(minHargaInput.value) || 0,
      maxHarga: Number(maxHargaInput.value) || 0,
      maxJarak: Number(jarakSelect.value) || 0,
      hanyaTersedia: tersediaCheckbox.checked,
      fasilitas: selectedFacilities(),
      sortBy: sortSelect.value
    };
  }

  function syncUrl(c) {
    const params = new URLSearchParams();
    if (c.keyword.trim()) params.set('q', c.keyword.trim());
    if (c.lokasi) params.set('lokasi', c.lokasi);
    if (c.tipe) params.set('tipe', c.tipe);
    if (c.minHarga > 0) params.set('minHarga', String(c.minHarga));
    if (c.maxHarga > 0) params.set('maxHarga', String(c.maxHarga));
    if (c.maxJarak > 0) params.set('jarak', String(c.maxJarak));
    if (c.hanyaTersedia) params.set('tersedia', '1');
    if (c.fasilitas.length) params.set('fasilitas', c.fasilitas.join(','));
    if (c.sortBy !== 'default') params.set('sort', c.sortBy);

    const query = params.toString();
    window.history.replaceState({}, '', query ? 'cari-kos.html?' + query : 'cari-kos.html');
  }

  function renderLocations(allKos, selectedLocation) {
    const locations = Array.from(new Set(allKos.map((kos) => String(kos.lokasi || '').trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, 'id'));

    locationQuickChips.innerHTML = [
      '<button type="button" class="location-chip' + (!selectedLocation ? ' active' : '') + '" data-location="" aria-pressed="' + (!selectedLocation) + '">Semua wilayah</button>',
      ...locations.map((location) =>
        '<button type="button" class="location-chip' + (selectedLocation === location ? ' active' : '') + '" data-location="' +
        KosUtils.escapeHTML(location) + '" aria-pressed="' + (selectedLocation === location) + '">' +
        KosUtils.escapeHTML(location) + '</button>'
      )
    ].join('');
  }

  function renderActiveFilters(c) {
    const chips = [];
    function add(key, label, value) {
      chips.push(
        '<button type="button" class="active-filter-chip" data-remove-filter="' + key + '"' +
        (value ? ' data-filter-value="' + KosUtils.escapeHTML(value) + '"' : '') + '>' +
        KosUtils.escapeHTML(label) + ' <span aria-hidden="true">×</span><span class="sr-only">Hapus filter</span></button>'
      );
    }
    if (c.keyword.trim()) add('keyword', 'Kata: ' + c.keyword.trim());
    if (c.lokasi) add('lokasi', c.lokasi);
    if (c.tipe) add('tipe', c.tipe);
    if (c.minHarga > 0) add('minHarga', 'Min ' + formatPrice(c.minHarga));
    if (c.maxHarga > 0) add('maxHarga', 'Maks ' + formatPrice(c.maxHarga));
    if (c.maxJarak > 0) add('jarak', '≤ ' + c.maxJarak + ' km');
    if (c.hanyaTersedia) add('tersedia', 'Kamar tersedia');
    c.fasilitas.forEach((facility) => add('fasilitas', facility, facility));

    activeFilterChips.innerHTML = chips.length
      ? '<span class="active-filter-label">Filter aktif</span>' + chips.join('') +
        '<button type="button" class="active-filter-clear" data-remove-filter="all">Hapus semua</button>'
      : '';
  }

  function updateBadges(c) {
    const count =
      (c.keyword.trim() ? 1 : 0) +
      (c.lokasi ? 1 : 0) +
      (c.tipe ? 1 : 0) +
      ((c.minHarga > 0 || c.maxHarga > 0) ? 1 : 0) +
      (c.maxJarak > 0 ? 1 : 0) +
      (c.hanyaTersedia ? 1 : 0) +
      c.fasilitas.length;

    activeFilterBadge.textContent = String(count);
    activeFilterBadge.style.display = count ? 'inline-flex' : 'none';
  }

  function updateCompareBar() {
    const count = selectedForCompare.size;
    const kosById = new Map(AppStorage.getKosList().map((kos) => [String(kos.id), kos]));
    compareBar.hidden = count === 0;
    compareCount.textContent = String(count);
    openCompareBtn.disabled = count < 2;

    grid.querySelectorAll('[data-compare-id]').forEach((button) => {
      const selected = selectedForCompare.has(button.dataset.compareId);
      const kos = kosById.get(button.dataset.compareId);
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
      if (kos) {
        const name = kos.nama || 'kos ini';
        button.setAttribute('aria-label', (selected ? 'Hapus ' : 'Tambahkan ') + name + (selected ? ' dari' : ' ke') + ' perbandingan');
        button.title = selected ? 'Hapus dari perbandingan' : 'Tambahkan ke perbandingan';
      }
      const label = button.querySelector('span');
      if (label) label.textContent = selected ? 'Dipilih' : 'Bandingkan';
    });
  }

  function render() {
    const allKos = AppStorage.getKosList();
    const validIds = new Set(allKos.map((kos) => kos.id));
    Array.from(selectedForCompare).forEach((id) => {
      if (!validIds.has(id)) selectedForCompare.delete(id);
    });

    const c = criteria();
    syncUrl(c);
    updateBadges(c);
    renderActiveFilters(c);
    renderLocations(allKos, c.lokasi);

    const filtered = FilterModule.apply(allKos, c);
    const nextCountSignature = filtered.length + ':' + allKos.length;
    countEl.setAttribute('aria-live', 'polite');
    countEl.setAttribute('aria-atomic', 'true');
    mobileFilterResultCount.setAttribute('aria-live', 'polite');
    countEl.innerHTML = 'Menampilkan <strong>' + filtered.length + '</strong> dari <strong>' + allKos.length + '</strong> kos';
    if (countEl.dataset.countSignature !== nextCountSignature) {
      countEl.dataset.countSignature = nextCountSignature;
      countEl.classList.remove('is-count-changing');
      void countEl.offsetWidth;
      countEl.classList.add('is-count-changing');
      countEl.addEventListener('animationend', () => countEl.classList.remove('is-count-changing'), { once: true });
    }
    mobileFilterResultCount.textContent = filtered.length + ' kos ditemukan';
    grid.classList.toggle('is-list-view', currentView === 'list');

    if (!filtered.length) {
      grid.innerHTML =
        '<div class="empty-state search-empty-enter" style="grid-column:1 / -1;">' +
          '<div class="empty-state-icon"><i data-lucide="search-x" width="26" height="26" aria-hidden="true"></i></div>' +
          '<h3>Kos tidak ditemukan</h3>' +
          '<p>Tidak ada kos yang sesuai. Hapus satu atau beberapa filter, atau reset pencarian.</p>' +
          '<button type="button" class="btn btn-primary btn-sm" id="emptyResetBtn">Reset Filter</button>' +
        '</div>';
    } else {
      grid.innerHTML = filtered.map((kos) => KosUtils.renderKosCard(kos, { enableDiscoveryActions: true })).join('');
      grid.querySelectorAll('.kos-card').forEach((card, index) => {
        card.classList.add('kos-card-animate');
        card.style.animationDelay = Math.min(index, 5) * 35 + 'ms';
      });
    }

    KosUtils.refreshIcons();
    updateCompareBar();
  }

  function resetFilters() {
    keywordInput.value = '';
    lokasiSelect.value = '';
    tipeSelect.value = '';
    minHargaInput.value = '';
    maxHargaInput.value = '';
    jarakSelect.value = '';
    tersediaCheckbox.checked = false;
    fasilitasCheckboxes.forEach((checkbox) => { checkbox.checked = false; });
    sortSelect.value = 'default';
    syncPriceRangesFromFields();
    render();
    KosUtils.showToast('Semua filter pencarian telah direset.', false, 'info');
  }

  function removeFilter(key, value) {
    if (key === 'all') { resetFilters(); return; }
    if (key === 'keyword') keywordInput.value = '';
    if (key === 'lokasi') lokasiSelect.value = '';
    if (key === 'tipe') tipeSelect.value = '';
    if (key === 'minHarga') minHargaInput.value = '';
    if (key === 'maxHarga') maxHargaInput.value = '';
    if (key === 'jarak') jarakSelect.value = '';
    if (key === 'tersedia') tersediaCheckbox.checked = false;
    if (key === 'fasilitas') {
      fasilitasCheckboxes.forEach((checkbox) => {
        if (checkbox.value === value) checkbox.checked = false;
      });
    }
    syncPriceRangesFromFields();
    render();
  }

  function openCompare() {
    const allKos = AppStorage.getKosList();
    const selected = Array.from(selectedForCompare)
      .map((id) => allKos.find((kos) => kos.id === id))
      .filter(Boolean);

    if (selected.length < 2) {
      KosUtils.showToast('Pilih minimal 2 kos untuk membandingkan.', true);
      return;
    }

    const previousFocus = document.activeElement;
    const rows = [
      ['Harga / bulan', (kos) => formatPrice(kos.harga)],
      ['Wilayah', (kos) => kos.lokasi || '—'],
      ['Tipe', (kos) => kos.tipe || '—'],
      ['Jarak', (kos) => kos.jarakText || '—'],
      ['Kamar tersedia', (kos) => (Number(kos.kamarTersedia) || 0) + ' / ' + (Number(kos.totalKamar) || '—')],
      ['Fasilitas', (kos) => (kos.fasilitas || []).join(', ') || '—']
    ];

    const overlay = document.createElement('div');
    overlay.className = 'kos-compare-backdrop';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'kosCompareTitle');
    overlay.innerHTML =
      '<section class="kos-compare-dialog" tabindex="-1">' +
        '<header><div><p>Perbandingan kos</p><h2 id="kosCompareTitle">Bandingkan pilihanmu</h2></div>' +
        '<button type="button" class="kos-dialog-close" aria-label="Tutup perbandingan">×</button></header>' +
        '<div class="kos-compare-scroll"><table><thead><tr><th>Detail</th>' +
        selected.map((kos) => '<th>' + KosUtils.escapeHTML(kos.nama) + '</th>').join('') +
        '</tr></thead><tbody>' +
        rows.map((row) => '<tr><th>' + row[0] + '</th>' +
          selected.map((kos) => '<td>' + KosUtils.escapeHTML(row[1](kos)) + '</td>').join('') +
        '</tr>').join('') +
        '</tbody></table></div></section>';

    document.body.appendChild(overlay);
    document.body.classList.add('kos-dialog-open');
    requestAnimationFrame(() => overlay.classList.add('open'));

    const close = () => {
      document.removeEventListener('keydown', onKey);
      overlay.classList.remove('open');
      window.setTimeout(() => {
        overlay.remove();
        document.body.classList.remove('kos-dialog-open');
        if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
      }, KosUtils.prefersReducedMotion() ? 0 : 180);
    };

    const onKey = (event) => {
      if (event.key === 'Escape') { close(); return; }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(overlay.querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) { event.preventDefault(); return; }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    overlay.querySelector('.kos-dialog-close').addEventListener('click', close);
    overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });
    overlay.querySelector('.kos-dialog-close').focus();
  }

  function setMobileFilterOpen(open) {
    filterPanel.classList.toggle('mobile-open', open);
    document.body.classList.toggle('filter-sheet-open', open);
    mobileFilterToggle.setAttribute('aria-expanded', String(open));
    if (open) closeMobileFilter.focus();
    else mobileFilterToggle.focus();
  }

  mobileFilterToggle.addEventListener('click', () => setMobileFilterOpen(!filterPanel.classList.contains('mobile-open')));
  closeMobileFilter.addEventListener('click', () => setMobileFilterOpen(false));
  applyMobileFiltersBtn.addEventListener('click', () => setMobileFilterOpen(false));

  document.addEventListener('pointerdown', (event) => {
    if (document.body.classList.contains('filter-sheet-open') &&
        !filterPanel.contains(event.target) && !mobileFilterToggle.contains(event.target)) {
      setMobileFilterOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!document.body.classList.contains('filter-sheet-open')) return;
    if (event.key === 'Escape') {
      setMobileFilterOpen(false);
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = Array.from(filterPanel.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
    )).filter((element) => element.getClientRects().length > 0);
    if (!focusable.length) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  [keywordInput, lokasiSelect, tipeSelect, minHargaInput, maxHargaInput, jarakSelect, tersediaCheckbox, sortSelect, ...fasilitasCheckboxes]
    .forEach((element) => {
      element.addEventListener('input', () => {
        if (element === minHargaInput) syncPriceRangesFromFields('min');
        if (element === maxHargaInput) syncPriceRangesFromFields('max');
        render();
      });
      element.addEventListener('change', render);
    });

  minPriceRange.addEventListener('input', () => {
    const minimum = Number(minPriceRange.value);
    const maximum = Number(maxPriceRange.value);
    if (minimum > maximum) maxPriceRange.value = String(minimum);
    minHargaInput.value = minimum > 0 ? String(minimum) : '';
    maxHargaInput.value = Number(maxPriceRange.value) < priceCeiling ? maxPriceRange.value : '';
    updatePriceRangeLabel();
    render();
  });

  maxPriceRange.addEventListener('input', () => {
    const maximum = Number(maxPriceRange.value);
    const minimum = Number(minPriceRange.value);
    if (maximum < minimum) minPriceRange.value = String(maximum);
    minHargaInput.value = Number(minPriceRange.value) > 0 ? minPriceRange.value : '';
    maxHargaInput.value = maximum < priceCeiling ? String(maximum) : '';
    updatePriceRangeLabel();
    render();
  });

  resetBtn.addEventListener('click', resetFilters);

  grid.addEventListener('click', (event) => {
    if (event.target.closest('#emptyResetBtn')) { resetFilters(); return; }

    const previewButton = event.target.closest('[data-quickview-id]');
    if (previewButton) {
      event.stopPropagation();
      const kos = AppStorage.getKosList().find((item) => item.id === previewButton.dataset.quickviewId);
      if (kos) KosUtils.openKosQuickView(kos);
      return;
    }

    const compareButton = event.target.closest('[data-compare-id]');
    if (compareButton) {
      event.stopPropagation();
      const id = compareButton.dataset.compareId;
      if (selectedForCompare.has(id)) selectedForCompare.delete(id);
      else if (selectedForCompare.size < 3) selectedForCompare.add(id);
      else {
        KosUtils.showToast('Perbandingan dibatasi maksimal 3 kos.', true);
        return;
      }
      updateCompareBar();
      KosUtils.pulseControl(compareButton, 'is-compare-pop');
    }
  });

  locationQuickChips.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-location]');
    if (!chip) return;
    lokasiSelect.value = chip.dataset.location;
    render();
  });

  activeFilterChips.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-remove-filter]');
    if (chip) removeFilter(chip.dataset.removeFilter, chip.dataset.filterValue || '');
  });

  document.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      currentView = button.dataset.view === 'list' ? 'list' : 'grid';
      document.querySelectorAll('[data-view]').forEach((item) => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      grid.classList.toggle('is-list-view', currentView === 'list');
    });
  });

  clearCompareBtn.addEventListener('click', () => {
    selectedForCompare.clear();
    updateCompareBar();
  });
  openCompareBtn.addEventListener('click', openCompare);
  KosUtils.bindFavoriteButtons(grid);

  initializePriceRange();
  render();

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.KOS || key === AppStorage.KEYS.FAVORITES) {
        initializePriceRange();
        render();
      }
    });
  }
});