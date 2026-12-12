/**
 * Logika halaman Detail Kos (detail-kos.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('cari');

  const container = document.getElementById('detailContent');
  const breadcrumbName = document.getElementById('breadcrumbKosName');

  const params = new URLSearchParams(window.location.search);
  const kosId = params.get('id');
  const kos = DetailModule.getKosById(kosId);

  if (!kos) {
    if (breadcrumbName) breadcrumbName.textContent = 'Tidak Ditemukan';
    container.innerHTML = `
      <div class="empty-state" style="margin: 16px 0 56px;">
        <div class="empty-state-icon"><i data-lucide="home" width="26" height="26" aria-hidden="true"></i></div>
        <h3>Data kos tidak ditemukan</h3>
        <p>Kos yang Anda cari tidak tersedia atau tautan tidak valid. Silakan pilih kos lainnya.</p>
        <a href="cari-kos.html" class="btn btn-primary btn-sm">Kembali ke Cari Kos</a>
      </div>
    `;
    KosUtils.refreshIcons();
    return;
  }

  document.title = `${kos.nama} — KosUNNES`;
  if (breadcrumbName) breadcrumbName.textContent = kos.nama;

  const gallery = kos.galeri && kos.galeri.length > 0 ? kos.galeri : [kos.foto];
  const tipeBadge = KosUtils.getTipeBadgeClass(kos.tipe);
  const statusBadge = KosUtils.getStatusBadgeClass(kos.statusKamar);
  const isAvailable = kos.kamarTersedia > 0;
  const availableRooms = Math.max(0, Number(kos.kamarTersedia) || 0);
  const totalRooms = Math.max(availableRooms, Number(kos.totalKamar) || 0);
  const availabilityPercent = totalRooms
    ? Math.round(Math.min(100, (availableRooms / totalRooms) * 100))
    : 0;
  const isFav = FavoriteModule.isFavorite(kos.id);

  const safeName = KosUtils.escapeHTML(kos.nama);
  const safeAlamat = KosUtils.escapeHTML(kos.alamat);
  const safeLokasi = KosUtils.escapeHTML(kos.lokasi);
  const safeJarak = KosUtils.escapeHTML(kos.jarakText);
  const safeDeskripsi = KosUtils.escapeHTML(kos.deskripsi);
  const safeId = encodeURIComponent(kos.id);

  function renderReviewsHtml(reviews) {
    if (!reviews || reviews.length === 0) {
      return '<p style="color:var(--text-muted); font-size:0.9rem;">Belum ada ulasan untuk kos ini.</p>';
    }
    return reviews
      .map(
        (r) => `
          <div class="review-item">
            <div class="review-item-header">
              <span class="review-author">${KosUtils.escapeHTML(r.nama)} &middot; ★ ${Number(r.rating) || 5}/5</span>
              <span class="review-date">${KosUtils.formatReviewDate(r.createdAt || r.tanggal)}</span>
            </div>
            <p class="review-comment">${KosUtils.escapeHTML(r.komentar)}</p>
          </div>
        `
      )
      .join('');
  }

  const initialReviews = DetailModule.getReviews(kos.id);
  const recommendedKos = AppStorage.getKosList()
    .filter((item) => item.id !== kos.id)
    .sort((a, b) =>
      Number(b.lokasi === kos.lokasi) - Number(a.lokasi === kos.lokasi) ||
      Number(b.tipe === kos.tipe) - Number(a.tipe === kos.tipe) ||
      (Number(a.harga) || 0) - (Number(b.harga) || 0)
    )
    .slice(0, 3);

  container.innerHTML = `
    <div class="detail-layout">
      <!-- Kolom Kiri: Galeri & Informasi Terstruktur -->
      <div class="detail-main">
        <div class="detail-gallery">
          <div class="detail-gallery-heading">
            <div>
              <span class="detail-gallery-eyebrow">GALERI HUNIAN</span>
              <strong>Ruang dan fasilitas</strong>
            </div>
            <span class="detail-gallery-counter" id="detailGalleryCounter" aria-live="polite">01 <i>/</i> ${String(gallery.length).padStart(2, '0')}</span>
          </div>
          <div class="detail-gallery-main">
            <img id="mainGalleryImg" src="${KosUtils.escapeHTML(gallery[0])}" alt="${safeName}" decoding="async">
            <div class="detail-gallery-controls" aria-label="Navigasi galeri">
              <button type="button" id="detailGalleryPrev" class="detail-gallery-arrow" aria-label="Foto sebelumnya">
                <i data-lucide="chevron-left" width="19" height="19" aria-hidden="true"></i>
              </button>
              <button type="button" id="detailGalleryNext" class="detail-gallery-arrow" aria-label="Foto berikutnya">
                <i data-lucide="chevron-right" width="19" height="19" aria-hidden="true"></i>
              </button>
            </div>
            <button type="button" id="detailGalleryZoomBtn" class="detail-gallery-zoom" aria-label="Buka galeri layar penuh">
              <i data-lucide="maximize-2" width="14" height="14" aria-hidden="true"></i>
              <span>Lihat semua foto</span>
            </button>
          </div>
          <div class="detail-gallery-thumbs" aria-label="Pilih foto galeri">
            ${gallery
              .map(
                (src, idx) => `
                  <button type="button" class="detail-thumb ${idx === 0 ? 'active' : ''}" data-thumb-index="${idx}" data-thumb-src="${KosUtils.escapeHTML(src)}" aria-label="Tampilkan foto ${idx + 1}" aria-current="${idx === 0 ? 'true' : 'false'}">
                    <img src="${KosUtils.escapeHTML(src)}" alt="" loading="lazy" decoding="async">
                    <span>${String(idx + 1).padStart(2, '0')}</span>
                  </button>
                `
              )
              .join('')}
          </div>
        </div>

        <article class="detail-article">
          <header class="detail-section detail-section-top">
            <div class="detail-header-badges">
              <span class="badge ${tipeBadge}">Kos ${KosUtils.escapeHTML(kos.tipe)}</span>
              <span class="badge ${statusBadge}">
                ${isAvailable ? `${KosUtils.escapeHTML(kos.statusKamar)} (${kos.kamarTersedia} kamar kosong)` : 'Kamar Penuh'}
              </span>
              <span class="kos-card-rating" id="detailRatingBadge">
                <i data-lucide="star" width="15" height="15" aria-hidden="true"></i>
                <span id="detailRatingText">${Number(kos.rating).toFixed(1)} (${initialReviews.length} ulasan)</span>
              </span>
            </div>

            <h1 class="detail-title">${safeName}</h1>
            <p class="detail-address">
              <i data-lucide="map-pin" width="17" height="17" aria-hidden="true"></i>
              ${safeAlamat}
            </p>
            <div class="detail-distance-pill">
              <i data-lucide="navigation" width="15" height="15" aria-hidden="true"></i>
              ${safeJarak}
            </div>
          </header>

          <section class="detail-section">
            <h2 class="detail-card-title">Deskripsi Kos</h2>
            <p class="detail-desc">${safeDeskripsi}</p>
          </section>

          <section class="detail-section">
            <h2 class="detail-card-title">Fasilitas Kamar &amp; Umum</h2>
            <div class="facility-tabs" role="tablist" aria-label="Kategori Fasilitas Kos">
              <button
                type="button"
                class="facility-tab"
                role="tab"
                id="tab-fasilitas-kamar"
                aria-selected="true"
                aria-controls="panel-fasilitas-kamar"
              >
                <i data-lucide="bed-double" width="15" height="15" aria-hidden="true"></i>
                Fasilitas Kamar (${(kos.fasilitasKamar || kos.fasilitas).length})
              </button>
              <button
                type="button"
                class="facility-tab"
                role="tab"
                id="tab-fasilitas-umum"
                aria-selected="false"
                aria-controls="panel-fasilitas-umum"
                tabindex="-1"
              >
                <i data-lucide="building-2" width="15" height="15" aria-hidden="true"></i>
                Fasilitas Umum (${(kos.fasilitasUmum || kos.fasilitas).length})
              </button>
              <button
                type="button"
                class="facility-tab"
                role="tab"
                id="tab-fasilitas-semua"
                aria-selected="false"
                aria-controls="panel-fasilitas-semua"
                tabindex="-1"
              >
                <i data-lucide="layers" width="15" height="15" aria-hidden="true"></i>
                Semua
              </button>
            </div>

            <div class="facility-panel" role="tabpanel" id="panel-fasilitas-kamar" aria-labelledby="tab-fasilitas-kamar">
              <ul class="facility-list">
                ${(kos.fasilitasKamar || kos.fasilitas)
                  .map((f) => `<li><i data-lucide="check-circle-2" width="16" height="16" aria-hidden="true"></i> ${KosUtils.escapeHTML(f)}</li>`)
                  .join('')}
              </ul>
            </div>

            <div class="facility-panel" role="tabpanel" id="panel-fasilitas-umum" aria-labelledby="tab-fasilitas-umum" hidden>
              <ul class="facility-list">
                ${(kos.fasilitasUmum || kos.fasilitas)
                  .map((f) => `<li><i data-lucide="check-circle-2" width="16" height="16" aria-hidden="true"></i> ${KosUtils.escapeHTML(f)}</li>`)
                  .join('')}
              </ul>
            </div>

            <div class="facility-panel" role="tabpanel" id="panel-fasilitas-semua" aria-labelledby="tab-fasilitas-semua" hidden>
              <div class="detail-facilities-grid">
                <div>
                  <h3 class="facility-group-title">Fasilitas Kamar</h3>
                  <ul class="facility-list">
                    ${(kos.fasilitasKamar || kos.fasilitas)
                      .map((f) => `<li><i data-lucide="check-circle-2" width="16" height="16" aria-hidden="true"></i> ${KosUtils.escapeHTML(f)}</li>`)
                      .join('')}
                  </ul>
                </div>
                <div>
                  <h3 class="facility-group-title">Fasilitas Umum</h3>
                  <ul class="facility-list">
                    ${(kos.fasilitasUmum || kos.fasilitas)
                      .map((f) => `<li><i data-lucide="check-circle-2" width="16" height="16" aria-hidden="true"></i> ${KosUtils.escapeHTML(f)}</li>`)
                      .join('')}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section class="detail-section">
            <details class="detail-accordion" open>
              <summary>
                <span>Peraturan &amp; Jam Akses</span>
                <i data-lucide="chevron-down" width="18" height="18" aria-hidden="true"></i>
              </summary>
              <div class="detail-accordion-body">
                <ul class="detail-rules-list">
                  ${(kos.peraturan || ['Menjaga kebersihan dan ketertiban bersama.'])
                    .map((rule) => `<li><i data-lucide="alert-circle" width="16" height="16" aria-hidden="true"></i> ${KosUtils.escapeHTML(rule)}</li>`)
                    .join('')}
                </ul>
                <div class="access-hours-box">
                  <i data-lucide="clock" width="18" height="18" aria-hidden="true"></i>
                  <div><strong>Jam Akses:</strong> ${KosUtils.escapeHTML(kos.jamAkses || '24 Jam')}</div>
                </div>
              </div>
            </details>
          </section>

          <section class="detail-section">
            <h2 class="detail-card-title">Lokasi Kawasan Sekitar UNNES</h2>
            <div class="detail-map-embed-wrap">
              <iframe
                title="Peta Kawasan ${safeLokasi} Sekitar UNNES"
                class="detail-map-iframe"
                loading="lazy"
                src="https://www.openstreetmap.org/export/embed.html?bbox=110.3750%2C-7.0650%2C110.4100%2C-7.0350&layer=mapnik&marker=-7.0506%2C110.3924"
              ></iframe>
            </div>
            <div class="detail-map-visual">
              <div class="map-route-info">
                <div class="map-pin-badge">
                  <i data-lucide="map-pin" width="22" height="22" aria-hidden="true"></i>
                </div>
                <div>
                  <strong>Kawasan ${safeLokasi}, Gunungpati, Semarang</strong>
                  <div style="font-size:0.88rem; color: var(--text-secondary);">
                    Perkiraan jarak: ${safeJarak}
                  </div>
                </div>
              </div>
              <a
                href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(kos.lokasi + ' Gunungpati UNNES Semarang')}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-outline-primary btn-sm"
              >
                <i data-lucide="external-link" width="15" height="15" aria-hidden="true"></i> Buka di Google Maps
              </a>
            </div>
          </section>

          <section class="detail-section">
            <h2 class="detail-card-title">Ulasan Penghuni</h2>
            <div id="reviewList" class="review-list">
              ${renderReviewsHtml(initialReviews)}
            </div>

            <form id="reviewForm" class="review-form">
              <h3 style="font-size: 0.96rem;">Tulis Ulasan Simulasi</h3>
              <div class="review-form-row">
                <input type="text" id="reviewName" class="form-control" placeholder="Nama Anda" required>
                <select id="reviewRating" class="form-select" aria-label="Rating ulasan">
                  <option value="5">★★★★★ (5/5)</option>
                  <option value="4">★★★★☆ (4/5)</option>
                  <option value="3">★★★☆☆ (3/5)</option>
                  <option value="2">★★☆☆☆ (2/5)</option>
                  <option value="1">★☆☆☆☆ (1/5)</option>
                </select>
              </div>
              <textarea id="reviewComment" class="form-control" rows="2" placeholder="Bagikan pengalaman Anda tentang kos ini..." required></textarea>
              <div>
                <button type="submit" class="btn btn-outline-primary btn-sm">Kirim Ulasan</button>
              </div>
            </form>
          </section>
        </article>
      </div>

      <!-- Kolom Kanan: Sidebar Pemesanan & Pengelola -->
      <aside class="detail-sidebar">
        <div class="booking-box">
          <div class="booking-price-row">
            <span class="booking-price">${KosUtils.formatRupiah(kos.harga)}</span>
            <span class="booking-period-label">/ bulan</span>
          </div>

          <div class="booking-availability ${isAvailable ? 'is-available' : 'is-full'}">
            <div class="booking-availability-heading">
              <span><i data-lucide="bed-double" width="15" height="15" aria-hidden="true"></i>Ketersediaan kamar</span>
              <strong>${totalRooms ? `${availableRooms} / ${totalRooms}` : 'Belum tersedia'}</strong>
            </div>
            ${totalRooms ? `<div class="booking-availability-track" role="progressbar" aria-label="Kamar tersedia" aria-valuemin="0" aria-valuemax="${totalRooms}" aria-valuenow="${availableRooms}"><span style="width:${availabilityPercent}%"></span></div>
            <p>${isAvailable ? `${availableRooms} kamar masih tersedia` : 'Saat ini seluruh kamar sudah terisi'}</p>` : '<p>Informasi jumlah kamar belum dicantumkan pengelola.</p>'}
          </div>

          <div class="filter-group" style="margin-bottom: 0;">
            <label for="periodeSelect" class="filter-label">Pilih Periode Sewa</label>
            <select id="periodeSelect" class="form-select">
              <option value="1">1 Bulan</option>
              <option value="3">3 Bulan (Triwulan)</option>
              <option value="6">6 Bulan (1 Semester)</option>
              <option value="12">12 Bulan (1 Tahun)</option>
            </select>
          </div>

          <div class="booking-estimate">
            <span>Estimasi Total</span>
            <strong id="estimasiTotal">${KosUtils.formatRupiah(kos.harga)}</strong>
          </div>

          <div class="booking-actions">
            ${
              isAvailable
                ? `<a id="btnPesanSekarang" href="pemesanan.html?id=${safeId}&durasi=1" class="btn btn-accent btn-lg">
                     <i data-lucide="calendar-check" width="18" height="18" aria-hidden="true"></i> Pesan Sekarang
                   </a>`
                : `<button type="button" class="btn btn-outline btn-lg" disabled>
                     Kamar Saat Ini Penuh
                   </button>`
            }
            <button type="button" id="btnDetailFav" class="btn btn-outline-primary" aria-pressed="${isFav ? 'true' : 'false'}">
              <i data-lucide="heart" width="17" height="17" aria-hidden="true"></i>
              <span>${isFav ? 'Tersimpan di Favorit' : 'Tambahkan ke Favorit'}</span>
            </button>
            <a href="chat.html?kos=${safeId}" class="btn btn-outline">
              <i data-lucide="message-square" width="17" height="17" aria-hidden="true"></i> Tanya Admin
            </a>
          </div>
        </div>

        <div class="owner-box">
          <h3 style="font-size: 0.96rem;">Informasi Pemilik / Pengelola</h3>
          <div class="owner-info">
            <div class="owner-avatar">${KosUtils.escapeHTML((kos.pemilik?.nama || 'P').charAt(0))}</div>
            <div>
              <div style="font-weight: 600; font-size: 0.94rem;">${KosUtils.escapeHTML(kos.pemilik?.nama || 'Pengelola Kos')}</div>
              <div style="font-size: 0.84rem; color: var(--text-secondary);">${KosUtils.escapeHTML(kos.pemilik?.telepon || '-')}</div>
            </div>
          </div>
        </div>
      </aside>
    </div>

    ${recommendedKos.length ? `
      <section class="detail-recommendations">
        <div class="section-header">
          <div><h2 class="section-title">Kos Lain yang Mungkin Cocok</h2><p class="section-subtitle">Pilihan dari data kos yang tersedia di sekitar UNNES.</p></div>
          <a href="cari-kos.html" class="btn btn-outline-primary btn-sm">Lihat semua kos</a>
        </div>
        <div id="detailRecommendationsGrid" class="kos-grid">${recommendedKos.map((item) => KosUtils.renderKosCard(item, { enableDiscoveryActions: true })).join('')}</div>
      </section>
    ` : ''}

    <!-- Sticky Mobile CTA Bar -->
    <div class="mobile-sticky-booking">
      <div>
        <div class="mobile-sticky-price">${KosUtils.formatRupiah(kos.harga)}<span>/bln</span></div>
        <div class="mobile-sticky-status">${isAvailable ? `${kos.kamarTersedia} kamar tersedia` : 'Kamar penuh'}</div>
      </div>
      <div style="display:flex; gap:8px; align-items:center;">
        <a href="chat.html?kos=${safeId}" class="btn btn-outline btn-sm" aria-label="Tanya Admin">
          <i data-lucide="message-square" width="16" height="16" aria-hidden="true"></i>
        </a>
        ${
          isAvailable
            ? `<a id="mobileBtnPesan" href="pemesanan.html?id=${safeId}&durasi=1" class="btn btn-accent">
                 Pesan Sekarang
               </a>`
            : `<button type="button" class="btn btn-outline" disabled>Penuh</button>`
        }
      </div>
    </div>
  `;

  // Interaksi galeri: thumbnail, keyboard native, lightbox, dan swipe di layar sentuh.
  const mainImg = document.getElementById('mainGalleryImg');
  const zoomBtn = document.getElementById('detailGalleryZoomBtn');
  const galleryMain = document.querySelector('.detail-gallery-main');
  const thumbButtons = Array.from(document.querySelectorAll('.detail-thumb'));
  let activeGalleryIndex = 0;
  let galleryDidSwipe = false;

  const galleryCounter = document.getElementById('detailGalleryCounter');
  const galleryPrev = document.getElementById('detailGalleryPrev');
  const galleryNext = document.getElementById('detailGalleryNext');

  function showGalleryImage(index) {
    if (!gallery.length || !mainImg) return;
    activeGalleryIndex = (index + gallery.length) % gallery.length;
    mainImg.classList.add('is-changing');
    mainImg.src = gallery[activeGalleryIndex];
    const nextImage = new Image();
    nextImage.onload = () => mainImg.classList.remove('is-changing');
    nextImage.onerror = () => mainImg.classList.remove('is-changing');
    nextImage.src = gallery[activeGalleryIndex];
    thumbButtons.forEach((button) => {
      const active = Number(button.dataset.thumbIndex) === activeGalleryIndex;
      button.classList.toggle('active', active);
      button.setAttribute('aria-current', active ? 'true' : 'false');
    });
    if (galleryCounter) {
      galleryCounter.innerHTML = String(activeGalleryIndex + 1).padStart(2, '0') +
        ' <i>/</i> ' + String(gallery.length).padStart(2, '0');
    }
  }

  thumbButtons.forEach((button) => {
    button.addEventListener('click', () => showGalleryImage(Number(button.dataset.thumbIndex) || 0));
  });
  if (galleryPrev) galleryPrev.addEventListener('click', () => showGalleryImage(activeGalleryIndex - 1));
  if (galleryNext) galleryNext.addEventListener('click', () => showGalleryImage(activeGalleryIndex + 1));

  if (galleryMain && gallery.length > 1) {
    let startX = 0;
    let startY = 0;
    galleryMain.addEventListener('touchstart', (event) => {
      const touch = event.changedTouches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      galleryDidSwipe = false;
    }, { passive: true });
    galleryMain.addEventListener('touchend', (event) => {
      const touch = event.changedTouches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;
      if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
        galleryDidSwipe = true;
        showGalleryImage(activeGalleryIndex + (deltaX < 0 ? 1 : -1));
        window.setTimeout(() => { galleryDidSwipe = false; }, 350);
      }
    }, { passive: true });
  }

  if (mainImg) {
    mainImg.addEventListener('click', () => {
      if (galleryDidSwipe) return;
      KosUtils.openLightbox(gallery, activeGalleryIndex, kos.nama);
    });
  }
  if (zoomBtn) {
    zoomBtn.addEventListener('click', () => KosUtils.openLightbox(gallery, activeGalleryIndex, kos.nama));
  }

  // Interactive Facility Tabs (ARIA tablist + keyboard navigation)
  const facilityTabs = Array.from(document.querySelectorAll('.facility-tab[role="tab"]'));
  const facilityPanels = Array.from(document.querySelectorAll('.facility-panel[role="tabpanel"]'));

  function activateFacilityTab(tab) {
    facilityTabs.forEach((t) => {
      const isSelected = t === tab;
      t.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      t.setAttribute('tabindex', isSelected ? '0' : '-1');
    });
    const targetId = tab.getAttribute('aria-controls');
    facilityPanels.forEach((panel) => {
      panel.hidden = panel.id !== targetId;
    });
  }

  facilityTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateFacilityTab(tab));
    tab.addEventListener('keydown', (e) => {
      let nextIdx = null;
      if (e.key === 'ArrowRight') nextIdx = (index + 1) % facilityTabs.length;
      if (e.key === 'ArrowLeft') nextIdx = (index - 1 + facilityTabs.length) % facilityTabs.length;
      if (e.key === 'Home') nextIdx = 0;
      if (e.key === 'End') nextIdx = facilityTabs.length - 1;
      if (nextIdx !== null) {
        e.preventDefault();
        activateFacilityTab(facilityTabs[nextIdx]);
        facilityTabs[nextIdx].focus();
      }
    });
  });

  // Interaksi Periode Sewa -> Update Estimasi & Link Pesan Sekarang (Desktop + Mobile Sticky)
  const periodeSelect = document.getElementById('periodeSelect');
  const estimasiEl = document.getElementById('estimasiTotal');
  const pesanBtn = document.getElementById('btnPesanSekarang');
  const mobilePesanBtn = document.getElementById('mobileBtnPesan');
  if (periodeSelect) {
    periodeSelect.addEventListener('change', () => {
      const durasi = Number(periodeSelect.value) || 1;
      estimasiEl.textContent = KosUtils.formatRupiah(kos.harga * durasi);
      const targetHref = `pemesanan.html?id=${safeId}&durasi=${durasi}`;
      if (pesanBtn) pesanBtn.href = targetHref;
      if (mobilePesanBtn) mobilePesanBtn.href = targetHref;
    });
  }

  // Interaksi Favorit
  const favBtn = document.getElementById('btnDetailFav');
  if (favBtn) {
    favBtn.addEventListener('click', () => {
      const added = FavoriteModule.toggle(kos.id);
      favBtn.setAttribute('aria-pressed', added ? 'true' : 'false');
      favBtn.querySelector('span').textContent = added
        ? 'Tersimpan di Favorit'
        : 'Tambahkan ke Favorit';
      KosUtils.showToast(
        added ? 'Kos ditambahkan ke daftar Favorit.' : 'Kos dihapus dari Favorit.'
      );
    });
  }

  // Interaksi Tambah Ulasan & Update Rating Kos
  const reviewForm = document.getElementById('reviewForm');
  const reviewListEl = document.getElementById('reviewList');
  const ratingTextEl = document.getElementById('detailRatingText');
  if (reviewForm) {
    reviewForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nama = document.getElementById('reviewName').value.trim();
      const rating = Number(document.getElementById('reviewRating').value);
      const komentar = document.getElementById('reviewComment').value.trim();
      if (!nama || !komentar) return;

      const result = DetailModule.addReview(kos.id, { nama, rating, komentar });
      reviewListEl.innerHTML = renderReviewsHtml(result.reviews);
      if (ratingTextEl) {
        ratingTextEl.textContent = `${result.rating.toFixed(1)} (${result.jumlahUlasan} ulasan)`;
      }
      reviewForm.reset();
      KosUtils.showToast('Ulasan Anda berhasil ditambahkan.');
    });
  }

  const recommendationGrid = document.getElementById('detailRecommendationsGrid');
  if (recommendationGrid) KosUtils.bindFavoriteButtons(recommendationGrid);

  KosUtils.refreshIcons();
});
