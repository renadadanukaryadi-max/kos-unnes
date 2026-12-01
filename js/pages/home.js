/**
 * Logika interaksi halaman Beranda (index.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('home');

  const popularGrid = document.getElementById('popularKosGrid');
  const wilayahGrid = document.getElementById('wilayahGrid');
  const areaGuideBody = document.getElementById('areaGuideTableBody');
  const searchForm = document.getElementById('heroSearchForm');

  // Render Rekomendasi Kos Populer
  if (popularGrid) {
    const allKos = AppStorage.getKosList();
    const popularKos = allKos.filter((k) => k.populer).slice(0, 6);
    const listToRender = popularKos.length > 0 ? popularKos : allKos.slice(0, 6);
    popularGrid.innerHTML = listToRender.map((k) => KosUtils.renderKosCard(k)).join('');
    KosUtils.bindFavoriteButtons(popularGrid);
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

  KosUtils.refreshIcons();
});
