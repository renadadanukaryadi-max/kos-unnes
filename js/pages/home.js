/**
 * Logika interaksi halaman Beranda (index.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('home');

  const topAdsGrid = document.getElementById('topAdsGrid');
  const wilayahGrid = document.getElementById('wilayahGrid');
  const areaGuideBody = document.getElementById('areaGuideTableBody');
  const searchForm = document.getElementById('heroSearchForm');
  const kosCounter = document.getElementById('homeKosCounter');
  const carouselPrev = document.getElementById('topAdsPrev');
  const carouselNext = document.getElementById('topAdsNext');
  const carouselControls = document.getElementById('topAdsCarouselControls');

  function updateKosCounter() {
    if (!kosCounter) return;
    const count = AppStorage.getKosList().length;
    kosCounter.textContent = count + ' kos terdaftar dalam katalog KosUNNES';
  }

  function updateCarouselControls() {
    if (!topAdsGrid || !carouselControls) return;
    const maxScroll = Math.max(0, topAdsGrid.scrollWidth - topAdsGrid.clientWidth);
    const hasOverflow = maxScroll > 4;
    carouselControls.hidden = !hasOverflow;
    if (carouselPrev) carouselPrev.disabled = !hasOverflow || topAdsGrid.scrollLeft <= 4;
    if (carouselNext) carouselNext.disabled = !hasOverflow || topAdsGrid.scrollLeft >= maxScroll - 4;
  }

  function scrollTopAds(direction) {
    if (!topAdsGrid) return;
    const card = topAdsGrid.querySelector('.kos-card, .kos-card-promo');
    if (!card) return;
    const gap = parseFloat(getComputedStyle(topAdsGrid).columnGap) || 20;
    topAdsGrid.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: KosUtils.prefersReducedMotion() ? 'auto' : 'smooth'
    });
  }

  if (carouselPrev) carouselPrev.addEventListener('click', () => scrollTopAds(-1));
  if (carouselNext) carouselNext.addEventListener('click', () => scrollTopAds(1));
  if (topAdsGrid) {
    topAdsGrid.addEventListener('scroll', updateCarouselControls, { passive: true });
    window.addEventListener('resize', updateCarouselControls, { passive: true });
  }

  // Render Top 3 Kos Terbaik (Slot Iklan)
  function renderTopAds() {
    if (!topAdsGrid) return;
    const maxSlots = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.AD_MAX_SLOTS) || 3;
    const activeAds = typeof AdModule !== 'undefined' ? AdModule.getActive() : [];
    const adminWa = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.ADMIN_WA) || '6281200001001';
    const waMsg = 'Halo Admin KosUNNES, saya tertarik memasang iklan kos di slot Top 3 Beranda.';
    const waLink = KosUtils.buildWaLink(adminWa, waMsg);

    const cardsHtml = activeAds.map((ad) =>
      KosUtils.renderKosCard(ad.kos, { rank: ad.slot, sponsored: true, enableDiscoveryActions: true })
    );

    const emptyCount = Math.max(0, maxSlots - activeAds.length);
    for (let i = 0; i < emptyCount; i += 1) {
      cardsHtml.push(`
        <div class="kos-card-promo">
          <div>
            <div class="kos-card-promo-icon">
              <i data-lucide="megaphone" width="22" height="22" aria-hidden="true"></i>
            </div>
          </div>
          <div>
            <span class="badge badge-limited" style="margin-bottom:8px;">Slot Top 3 Tersedia</span>
            <h3>Pasang iklan kosmu di sini</h3>
            <p>Tampilkan kos Anda di urutan teratas Beranda agar lebih cepat ditemukan mahasiswa UNNES.</p>
          </div>
          <a href="${KosUtils.escapeHTML(waLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm">
            <i data-lucide="message-circle" width="15" height="15" aria-hidden="true"></i> Hubungi Admin via WA
          </a>
        </div>
      `);
    }

    topAdsGrid.innerHTML = cardsHtml.join('');
    KosUtils.refreshIcons();
    KosUtils.updateGlobalCompareUI();
    requestAnimationFrame(updateCarouselControls);
  }

  if (topAdsGrid) {
    renderTopAds();
    KosUtils.bindFavoriteButtons(topAdsGrid);
  }
  updateKosCounter();

  // Render area-first navigation from the real catalog and supplied area dataset.
  if (wilayahGrid && typeof KATEGORI_WILAYAH !== 'undefined') {
    const allKos = AppStorage.getKosList();
    wilayahGrid.innerHTML = KATEGORI_WILAYAH.map((w, index) => {
      const countInArea = allKos.filter((k) => k.lokasi === w.nama).length;
      const number = String(index + 1).padStart(2, '0');
      return `
        <a href="cari-kos.html?lokasi=${encodeURIComponent(w.nama)}" class="hero-area-row" aria-label="Cari kos di ${KosUtils.escapeHTML(w.nama)}, ${countInArea} kos tercatat">
          <span class="hero-area-index">${number}</span>
          <span class="hero-area-copy">
            <strong>${KosUtils.escapeHTML(w.nama)}</strong>
            <small>${KosUtils.escapeHTML(w.jarakKampus)}</small>
          </span>
          <span class="hero-area-count">
            <strong>${countInArea}</strong>
            <small>kos</small>
          </span>
          <i data-lucide="arrow-up-right" width="16" height="16" aria-hidden="true"></i>
        </a>
      `;
    }).join('');
    KosUtils.refreshIcons();
  }

  // Render Panduan Wilayah & Estimasi Biaya Sekitar UNNES
  if (areaGuideBody && typeof KATEGORI_WILAYAH !== 'undefined') {
    const allKos = AppStorage.getKosList();
    areaGuideBody.innerHTML = KATEGORI_WILAYAH.map((w) => {
      const countInArea = allKos.filter((k) => k.lokasi === w.nama).length;
      return `
        <tr>
          <td>
            <a href="cari-kos.html?lokasi=${encodeURIComponent(w.nama)}" class="text-primary" style="font-weight: 700;">
              ${KosUtils.escapeHTML(w.nama)}
            </a>
          </td>
          <td>${KosUtils.escapeHTML(w.gerbangTerdekat)}</td>
          <td>${KosUtils.escapeHTML(w.estimasiWaktu)}</td>
          <td><strong>${KosUtils.escapeHTML(w.rataHarga)}</strong></td>
          <td>${countInArea} kos terdaftar</td>
        </tr>
      `;
    }).join('');
  }

  // Handle Pencarian dari Hero Banner
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const params = new URLSearchParams();
      const q = document.getElementById('heroQuery').value.trim();
      const tipe = document.getElementById('heroTipe').value;
      const maxHarga = document.getElementById('heroMaxHarga').value;

      if (q) params.set('q', q);
      if (tipe) params.set('tipe', tipe);
      if (maxHarga) params.set('maxHarga', maxHarga);

      const queryString = params.toString();
      window.location.href = queryString ? `cari-kos.html?${queryString}` : 'cari-kos.html';
    });
  }

  // Sinkronisasi real-time antar tab untuk Top 3 & ketersediaan kamar
  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (
        key === AppStorage.KEYS.ADS ||
        key === AppStorage.KEYS.KOS ||
        key === AppStorage.KEYS.FAVORITES
      ) {
        renderTopAds();
        if (key === AppStorage.KEYS.KOS) updateKosCounter();
      }
    });
  }

  KosUtils.refreshIcons();
  KosUtils.initScrollReveal();
});
