/**
 * Logika interaksi halaman Beranda (index.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('home');

  const topAdsGrid = document.getElementById('topAdsGrid');
  const wilayahGrid = document.getElementById('wilayahGrid');
  const areaGuideBody = document.getElementById('areaGuideTableBody');
  const searchForm = document.getElementById('heroSearchForm');

  // Render Top 3 Kos Terbaik (Slot Iklan)
  function renderTopAds() {
    if (!topAdsGrid) return;
    const maxSlots = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.AD_MAX_SLOTS) || 3;
    const activeAds = typeof AdModule !== 'undefined' ? AdModule.getActive() : [];
    const adminWa = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.ADMIN_WA) || '6281200001001';
    const waMsg = 'Halo Admin KosUNNES, saya tertarik memasang iklan kos di slot Top 3 Beranda.';
    const waLink = KosUtils.buildWaLink(adminWa, waMsg);

    const cardsHtml = activeAds.map((ad) =>
      KosUtils.renderKosCard(ad.kos, { rank: ad.slot, sponsored: true })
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
  }

  if (topAdsGrid) {
    renderTopAds();
    KosUtils.bindFavoriteButtons(topAdsGrid);
  }

  // Render Kategori Wilayah
  if (wilayahGrid && typeof KATEGORI_WILAYAH !== 'undefined') {
    wilayahGrid.innerHTML = KATEGORI_WILAYAH.map(
      (w) => `
        <a href="cari-kos.html?lokasi=${encodeURIComponent(w.nama)}" class="wilayah-card">
          <div class="wilayah-icon">
            <i data-lucide="${KosUtils.escapeHTML(w.ikon)}" width="22" height="22" aria-hidden="true"></i>
          </div>
          <div class="wilayah-info">
            <h3>${KosUtils.escapeHTML(w.nama)}</h3>
            <div class="wilayah-distance">${KosUtils.escapeHTML(w.jarakKampus)}</div>
            <p class="wilayah-desc">${KosUtils.escapeHTML(w.deskripsi)}</p>
          </div>
          <i data-lucide="arrow-up-right" width="16" height="16" class="wilayah-arrow" aria-hidden="true"></i>
        </a>
      `
    ).join('');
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
      }
    });
  }

  KosUtils.refreshIcons();
  KosUtils.initScrollReveal();
});
