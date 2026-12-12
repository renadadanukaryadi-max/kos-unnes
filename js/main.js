/**
 * Utilitas global, sanitasi HTML, tanggal lokal, dan renderer kartu kos.
 */
const KosUtils = {
  globalCompareIds: new Set(),

  escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(angka);
  },

  resolveAssetPath(path, inAdmin = false) {
    const raw = String(path || '').trim();
    if (!raw) return inAdmin ? '../assets/images/kos/kos-1.svg' : 'assets/images/kos/kos-1.svg';
    if (/^(https?:|data:|blob:|\/)/i.test(raw)) return raw;
    return inAdmin ? `../${raw}` : raw;
  },

  /**
   * Menghasilkan tanggal lokal format YYYY-MM-DD (menghindari pergeseran UTC).
   */
  getLocalDateString(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  },

  formatReviewDate(isoString) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return this.escapeHTML(isoString);

    const diffMs = Date.now() - date.getTime();
    if (diffMs >= 0 && diffMs < 120000) {
      return 'Baru saja';
    }
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  },

  validateWhatsApp(phone) {
    const cleaned = String(phone || '').replace(/[\s\-().]/g, '');
    return /^(?:\+62|62|0)8[1-9][0-9]{7,11}$/.test(cleaned);
  },

  /**
   * Mengubah format nomor WA (08xx / +628xx / 628xx) ke format internasional tanpa '+' (628xx).
   */
  toWaNumber(phone) {
    let cleaned = String(phone || '').replace(/[\s\-().+]/g, '').replace(/[^\d]/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = `62${cleaned.slice(1)}`;
    } else if (cleaned.startsWith('8')) {
      cleaned = `62${cleaned}`;
    }
    return cleaned;
  },

  /**
   * Membuat tautan WhatsApp wa.me dengan pesan yang sudah di-encode aman.
   */
  buildWaLink(phone, message = '') {
    const num = this.toWaNumber(phone);
    const text = message ? `?text=${encodeURIComponent(message)}` : '';
    return `https://wa.me/${num}${text}`;
  },

  /**
   * Sumber kebenaran tunggal untuk menurunkan status kamar dari jumlah kamar tersedia.
   */
  deriveRoomStatus(count) {
    const n = Number(count) || 0;
    if (n <= 0) return 'Penuh';
    if (n <= 2) return 'Terbatas';
    return 'Tersedia';
  },

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
      document.querySelectorAll('svg.lucide').forEach((svg) => {
        if (!svg.hasAttribute('aria-label')) {
          svg.setAttribute('aria-hidden', 'true');
        }
      });
    }
  },

  showToast(message, isError = false, type = '') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }

    const variantClass = isError ? 'toast-error' : type === 'info' ? 'toast-info' : 'toast-success';
    const iconName = isError ? 'alert-circle' : type === 'info' ? 'info' : 'check-circle';

    const toast = document.createElement('div');
    toast.className = `toast ${variantClass}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <i data-lucide="${iconName}" width="18" height="18" aria-hidden="true"></i>
      <span>${this.escapeHTML(message)}</span>
      <button type="button" class="toast-close" aria-label="Tutup notifikasi">
        <i data-lucide="x" width="15" height="15" aria-hidden="true"></i>
      </button>
    `;
    container.appendChild(toast);
    this.refreshIcons();

    const dismiss = () => {
      if (toast.classList.contains('toast-exit')) return;
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 220);
    };

    const closeBtn = toast.querySelector('.toast-close');
    if (closeBtn) closeBtn.addEventListener('click', dismiss);

    setTimeout(dismiss, 3200);
  },

  prefersReducedMotion() {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  },

  pulseControl(element, className) {
    if (!element || this.prefersReducedMotion()) return;
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    element.addEventListener('animationend', () => {
      element.classList.remove(className);
    }, { once: true });
  },

  trapFocus(container, event) {
    if (!container || event.key !== 'Tab') return;
    const focusable = Array.from(
      container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((element) => element.getClientRects().length > 0 && !element.hasAttribute('hidden'));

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
  },

  initScrollReveal(root = document) {
    const targets = root.querySelectorAll('.reveal-on-scroll, .reveal-stagger');
    if (!targets.length) return;

    if (this.prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -24px 0px' }
    );

    // Progressive enhancement: content hides only after an observer is ready.
    document.documentElement.classList.add('motion-reveal-ready');

    targets.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        observer.observe(el);
      }
    });
  },

  animateCounters(root = document) {
    const els = root.querySelectorAll('[data-count-to]');
    if (!els.length) return;

    const reduce = this.prefersReducedMotion();
    els.forEach((el) => {
      const target = Number(el.getAttribute('data-count-to'));
      const prefix = el.getAttribute('data-count-prefix') || '';
      const suffix = el.getAttribute('data-count-suffix') || '';
      const isCurrency = el.getAttribute('data-count-currency') === '1';

      if (!Number.isFinite(target) || reduce) {
        el.textContent = isCurrency
          ? this.formatRupiah(target || 0)
          : `${prefix}${target}${suffix}`;
        return;
      }

      const duration = 520;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(target * eased);
        el.textContent = isCurrency
          ? this.formatRupiah(current)
          : `${prefix}${current}${suffix}`;
        if (progress < 1) {
          requestAnimationFrame(step);
        }
      };
      requestAnimationFrame(step);
    });
  },

  confirmModal({
    title = 'Konfirmasi Tindakan',
    message = 'Apakah Anda yakin ingin melanjutkan?',
    confirmText = 'Ya, Lanjutkan',
    cancelText = 'Batal',
    variant = 'primary',
    icon = 'help-circle'
  } = {}) {
    return new Promise((resolve) => {
      const prevFocus = document.activeElement;
      const backdrop = document.createElement('div');
      backdrop.className = 'app-modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-labelledby', 'appModalTitle');

      const iconClass = variant === 'danger' ? 'danger' : variant === 'warning' ? 'warning' : '';
      const confirmBtnClass = variant === 'danger' ? 'btn btn-danger-outline' : 'btn btn-primary';

      backdrop.innerHTML = `
        <div class="app-modal">
          <div class="app-modal-header">
            <div class="app-modal-icon ${iconClass}">
              <i data-lucide="${this.escapeHTML(icon)}" width="20" height="20" aria-hidden="true"></i>
            </div>
            <div>
              <h3 id="appModalTitle" class="app-modal-title">${this.escapeHTML(title)}</h3>
            </div>
          </div>
          <div class="app-modal-body">${this.escapeHTML(message)}</div>
          <div class="app-modal-footer">
            <button type="button" class="btn btn-outline btn-sm js-modal-cancel">${this.escapeHTML(cancelText)}</button>
            <button type="button" class="${confirmBtnClass} btn-sm js-modal-confirm">${this.escapeHTML(confirmText)}</button>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
      this.refreshIcons();

      requestAnimationFrame(() => backdrop.classList.add('open'));

      const cancelBtn = backdrop.querySelector('.js-modal-cancel');
      const confirmBtn = backdrop.querySelector('.js-modal-confirm');
      confirmBtn.focus();

      const cleanup = (result) => {
        document.removeEventListener('keydown', onKey);
        backdrop.classList.remove('open');
        setTimeout(() => {
          backdrop.remove();
          if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
          resolve(result);
        }, 180);
      };

      const onKey = (e) => {
        if (e.key === 'Escape') {
          cleanup(false);
          return;
        }
        this.trapFocus(backdrop, e);
      };
      document.addEventListener('keydown', onKey);

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) cleanup(false);
      });
      cancelBtn.addEventListener('click', () => cleanup(false));
      confirmBtn.addEventListener('click', () => cleanup(true));
    });
  },

  promptModal({
    title = 'Masukkan Keterangan',
    message = '',
    placeholder = 'Tulis di sini...',
    defaultValue = '',
    confirmText = 'Simpan',
    cancelText = 'Batal'
  } = {}) {
    return new Promise((resolve) => {
      const prevFocus = document.activeElement;
      const backdrop = document.createElement('div');
      backdrop.className = 'app-modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-labelledby', 'appPromptTitle');

      backdrop.innerHTML = `
        <div class="app-modal">
          <div class="app-modal-header">
            <div class="app-modal-icon warning">
              <i data-lucide="edit-3" width="20" height="20" aria-hidden="true"></i>
            </div>
            <div>
              <h3 id="appPromptTitle" class="app-modal-title">${this.escapeHTML(title)}</h3>
            </div>
          </div>
          <div class="app-modal-body">
            ${message ? `<p style="margin-bottom:10px;">${this.escapeHTML(message)}</p>` : ''}
            <input type="text" class="form-control js-prompt-input" placeholder="${this.escapeHTML(placeholder)}" value="${this.escapeHTML(defaultValue)}">
          </div>
          <div class="app-modal-footer">
            <button type="button" class="btn btn-outline btn-sm js-modal-cancel">${this.escapeHTML(cancelText)}</button>
            <button type="button" class="btn btn-primary btn-sm js-modal-confirm">${this.escapeHTML(confirmText)}</button>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
      this.refreshIcons();
      requestAnimationFrame(() => backdrop.classList.add('open'));

      const input = backdrop.querySelector('.js-prompt-input');
      const cancelBtn = backdrop.querySelector('.js-modal-cancel');
      const confirmBtn = backdrop.querySelector('.js-modal-confirm');
      input.focus();

      const cleanup = (result) => {
        document.removeEventListener('keydown', onKey);
        backdrop.classList.remove('open');
        setTimeout(() => {
          backdrop.remove();
          if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
          resolve(result);
        }, 180);
      };

      const onKey = (e) => {
        if (e.key === 'Escape') {
          cleanup(null);
          return;
        }
        if (e.key === 'Enter') {
          cleanup(input.value);
          return;
        }
        this.trapFocus(backdrop, e);
      };
      document.addEventListener('keydown', onKey);

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) cleanup(null);
      });
      cancelBtn.addEventListener('click', () => cleanup(null));
      confirmBtn.addEventListener('click', () => cleanup(input.value));
    });
  },

  openLightbox(images = [], startIndex = 0, title = 'Galeri Kos') {
    if (!Array.isArray(images) || images.length === 0) return;
    let current = Math.max(0, Math.min(startIndex, images.length - 1));
    const prevFocus = document.activeElement;

    const backdrop = document.createElement('div');
    backdrop.className = 'lightbox-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', `Pratinjau Foto ${title}`);

    backdrop.innerHTML = `
      <button type="button" class="lightbox-close" aria-label="Tutup pratinjau">
        <i data-lucide="x" width="22" height="22" aria-hidden="true"></i>
      </button>
      ${
        images.length > 1
          ? `<button type="button" class="lightbox-nav lightbox-prev" aria-label="Foto sebelumnya">
               <i data-lucide="chevron-left" width="24" height="24" aria-hidden="true"></i>
             </button>
             <button type="button" class="lightbox-nav lightbox-next" aria-label="Foto berikutnya">
               <i data-lucide="chevron-right" width="24" height="24" aria-hidden="true"></i>
             </button>`
          : ''
      }
      <div class="lightbox-stage">
        <img src="${this.escapeHTML(images[current])}" alt="${this.escapeHTML(title)}">
        <div class="lightbox-caption">${this.escapeHTML(title)} &middot; Foto ${current + 1} dari ${images.length}</div>
      </div>
    `;

    document.body.appendChild(backdrop);
    this.refreshIcons();
    requestAnimationFrame(() => backdrop.classList.add('open'));

    const imgEl = backdrop.querySelector('.lightbox-stage img');
    const captionEl = backdrop.querySelector('.lightbox-caption');
    const closeBtn = backdrop.querySelector('.lightbox-close');
    closeBtn.focus();

    const updateSlide = (nextIndex) => {
      current = (nextIndex + images.length) % images.length;
      imgEl.src = images[current];
      captionEl.textContent = `${title} · Foto ${current + 1} dari ${images.length}`;
    };

    let touchStartX = 0;
    let touchStartY = 0;
    const stage = backdrop.querySelector('.lightbox-stage');
    stage.addEventListener('touchstart', (event) => {
      const touch = event.changedTouches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
    }, { passive: true });
    stage.addEventListener('touchend', (event) => {
      if (images.length < 2) return;
      const touch = event.changedTouches[0];
      const deltaX = touch.clientX - touchStartX;
      const deltaY = touch.clientY - touchStartY;
      if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
        updateSlide(current + (deltaX < 0 ? 1 : -1));
      }
    }, { passive: true });

    const close = () => {
      document.removeEventListener('keydown', onKey);
      backdrop.classList.remove('open');
      setTimeout(() => {
        backdrop.remove();
        if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
      }, 180);
    };

    const onKey = (e) => {
      if (e.key === 'Escape') {
        close();
        return;
      }
      if (e.key === 'ArrowLeft' && images.length > 1) updateSlide(current - 1);
      if (e.key === 'ArrowRight' && images.length > 1) updateSlide(current + 1);
      this.trapFocus(backdrop, e);
    };
    document.addEventListener('keydown', onKey);

    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    const prevBtn = backdrop.querySelector('.lightbox-prev');
    const nextBtn = backdrop.querySelector('.lightbox-next');
    if (prevBtn) prevBtn.addEventListener('click', () => updateSlide(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => updateSlide(current + 1));
  },

  getTipeBadgeClass(tipe) {
    const lower = (tipe || '').toLowerCase();
    if (lower === 'putra') return 'badge-putra';
    if (lower === 'putri') return 'badge-putri';
    return 'badge-campur';
  },

  getStatusBadgeClass(status) {
    const lower = (status || '').toLowerCase();
    if (lower === 'tersedia') return 'badge-available';
    if (lower === 'terbatas') return 'badge-limited';
    return 'badge-full';
  },

  /**
   * Merender HTML kartu kos dengan sanitasi & atribut aksesibilitas lengkap.
   * @param {object} kos
   * @param {{ rank?: number, sponsored?: boolean }} [options]
   */
  renderKosCard(kos, options = {}) {
    const availableRooms = Math.max(0, Number(kos.kamarTersedia) || 0);
    const totalRooms = Math.max(availableRooms, Number(kos.totalKamar) || 0);
    const hasRoomData = totalRooms > 0;
    const availabilityPercent = hasRoomData
      ? Math.round(Math.min(100, (availableRooms / totalRooms) * 100))
      : 0;
    const isFav = FavoriteModule.isFavorite(kos.id);
    const derivedStatus = this.deriveRoomStatus(availableRooms);
    const tipeBadge = this.getTipeBadgeClass(kos.tipe);
    const statusBadge = this.getStatusBadgeClass(derivedStatus);
    const statusLabel = availableRooms > 0
      ? `${this.escapeHTML(derivedStatus)} · ${availableRooms} kamar`
      : 'Kamar penuh';

    const facilitiesHtml = (kos.fasilitas || [])
      .slice(0, 3)
      .map((facility) => `<span class="facility-chip">${this.escapeHTML(facility)}</span>`)
      .join('');

    const safeId = encodeURIComponent(kos.id);
    const safeName = this.escapeHTML(kos.nama);
    const safeLokasi = this.escapeHTML(kos.lokasi || 'Gunungpati');
    const safeJarak = this.escapeHTML(kos.jarakText || 'Jarak belum dicantumkan');
    const safeFoto = this.escapeHTML(kos.foto || 'assets/images/kos/kos-1.svg');
    const safeDeskripsi = this.escapeHTML(kos.deskripsi || '');
    const rankBadge = options.rank
      ? `<span class="badge badge-rank">#${Number(options.rank)}</span>`
      : '';
    const sponsoredBadge = options.sponsored
      ? '<span class="badge badge-sponsored" title="Slot promosi berbayar">Iklan</span>'
      : '';
    const rating = Number(kos.rating);
    const reviewCount = Math.max(0, Number(kos.jumlahUlasan) || 0);
    const ratingHtml = Number.isFinite(rating) && reviewCount > 0
      ? `<span class="kos-card-rating"><i data-lucide="star" width="14" height="14" aria-hidden="true"></i>${rating.toFixed(1)} <small>(${reviewCount})</small></span>`
      : '<span class="kos-card-no-rating">Belum ada ulasan</span>';

    const availabilityHtml = hasRoomData
      ? `<div class="kos-card-availability">
          <div class="kos-card-availability-meta">
            <span>${availableRooms > 0 ? 'Kamar tersedia' : 'Saat ini penuh'}</span>
            <strong>${availableRooms} <small>/ ${totalRooms}</small></strong>
          </div>
          <div class="kos-card-availability-track" role="progressbar" aria-label="Ketersediaan kamar ${safeName}" aria-valuemin="0" aria-valuemax="${totalRooms}" aria-valuenow="${availableRooms}">
            <span style="width:${availabilityPercent}%"></span>
          </div>
        </div>`
      : '<div class="kos-card-availability kos-card-availability-unknown">Informasi ketersediaan belum tersedia</div>';

    const discoveryActions = options.enableDiscoveryActions
      ? '<div class="kos-card-tools">' +
        '<button type="button" class="kos-card-action" data-quickview-id="' + this.escapeHTML(kos.id) + '" aria-label="Lihat pratinjau ' + safeName + '">' +
          '<i data-lucide="eye" width="15" height="15" aria-hidden="true"></i><span>Pratinjau</span></button>' +
        '<button type="button" class="kos-card-action kos-card-compare" data-compare-id="' + this.escapeHTML(kos.id) + '" aria-pressed="false">' +
          '<i data-lucide="scale" width="15" height="15" aria-hidden="true"></i><span>Bandingkan</span></button></div>'
      : '';

    return `
      <article class="kos-card${options.sponsored ? ' kos-card-sponsored' : ''}" data-kos-id="${this.escapeHTML(kos.id)}" data-kos-href="detail-kos.html?id=${safeId}">
        <div class="kos-card-media">
          <img src="${safeFoto}" alt="${safeName}" loading="lazy" decoding="async">
          <div class="kos-card-badges">
            ${rankBadge}
            ${sponsoredBadge}
            <span class="badge ${tipeBadge}">Kos ${this.escapeHTML(kos.tipe)}</span>
            <span class="badge ${statusBadge}">${statusLabel}</span>
          </div>
          <button
            type="button"
            class="kos-card-fav ${isFav ? 'active' : ''}"
            data-fav-id="${this.escapeHTML(kos.id)}"
            aria-label="${isFav ? 'Hapus' : 'Simpan'} ${safeName} ${isFav ? 'dari' : 'ke'} favorit"
            aria-pressed="${isFav ? 'true' : 'false'}"
            title="${isFav ? 'Hapus dari Favorit' : 'Tambahkan ke Favorit'}"
          >
            <i data-lucide="heart" width="18" height="18" aria-hidden="true"></i>
          </button>
          <div class="kos-card-media-caption">
            <span class="kos-card-media-location"><i data-lucide="map-pin" width="13" height="13" aria-hidden="true"></i>${safeLokasi}, Gunungpati</span>
            <span class="kos-card-media-distance"><i data-lucide="navigation" width="12" height="12" aria-hidden="true"></i>${safeJarak}</span>
          </div>
        </div>

        <div class="kos-card-body">
          <div class="kos-card-meta-top">
            ${ratingHtml}
            <span class="kos-card-type-note">${this.escapeHTML(kos.tipe || 'Kos')}</span>
          </div>
          <h3 class="kos-card-title">${safeName}</h3>
          ${safeDeskripsi ? `<p class="kos-card-description">${safeDeskripsi}</p>` : ''}
          <div class="kos-card-facilities">${facilitiesHtml || '<span class="facility-chip">Fasilitas belum dicantumkan</span>'}</div>
          ${availabilityHtml}
          ${discoveryActions}
          <div class="kos-card-footer">
            <div class="kos-card-price">${this.formatRupiah(kos.harga)}<span>/bulan</span></div>
            <a href="detail-kos.html?id=${safeId}" class="btn btn-primary btn-sm" aria-label="Lihat detail ${safeName}">
              Lihat Detail <i data-lucide="arrow-up-right" width="14" height="14" aria-hidden="true"></i>
            </a>
          </div>
        </div>
      </article>
    `;
  },

  /**
   * Mendelegasikan klik tombol favorit dan klik kartu untuk membuka detail.
   */
  /**
   * Preview a real kos record without navigating away from search.
   */
  openKosQuickView(kos) {
    if (!kos) return;
    const previousFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'kos-quickview-backdrop';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'kosQuickViewTitle');
    const photo = this.escapeHTML(kos.foto || 'assets/images/kos/kos-1.svg');
    const facilities = (kos.fasilitas || []).map((item) => '<span class="facility-chip">' + this.escapeHTML(item) + '</span>').join('');
    const roomStatus = this.deriveRoomStatus(kos.kamarTersedia);
    const statusClass = this.getStatusBadgeClass(roomStatus);
    overlay.innerHTML =
      '<section class="kos-quickview-dialog">' +
        '<button type="button" class="kos-dialog-close" aria-label="Tutup pratinjau">×</button>' +
        '<div class="kos-quickview-media"><img src="' + photo + '" alt="' + this.escapeHTML(kos.nama) + '"></div>' +
        '<div class="kos-quickview-content">' +
          '<span class="badge ' + statusClass + '">' + this.escapeHTML(roomStatus) + ' · ' + (Number(kos.kamarTersedia) || 0) + ' kamar</span>' +
          '<p class="kos-quickview-location">' + this.escapeHTML(kos.lokasi || 'Gunungpati') + ', Gunungpati</p>' +
          '<h2 id="kosQuickViewTitle">' + this.escapeHTML(kos.nama) + '</h2>' +
          '<p class="kos-quickview-price">' + this.formatRupiah(kos.harga) + '<span> / bulan</span></p>' +
          '<p>' + this.escapeHTML(kos.deskripsi || 'Informasi deskripsi belum tersedia.') + '</p>' +
          '<div class="kos-quickview-facilities">' + (facilities || '<span class="facility-chip">Fasilitas belum dicantumkan</span>') + '</div>' +
          '<div class="kos-quickview-actions"><a class="btn btn-primary" href="detail-kos.html?id=' + encodeURIComponent(kos.id) + '">Lihat detail lengkap</a>' +
          '<button type="button" class="btn btn-outline js-close-quickview">Tutup</button></div>' +
        '</div></section>';
    document.body.appendChild(overlay);
    document.body.classList.add('kos-dialog-open');
    this.refreshIcons();
    requestAnimationFrame(() => overlay.classList.add('open'));
    const close = () => {
      document.removeEventListener('keydown', onEscape);
      overlay.classList.remove('open');
      window.setTimeout(() => {
        overlay.remove();
        document.body.classList.remove('kos-dialog-open');
        if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
      }, this.prefersReducedMotion() ? 0 : 180);
    };
    const onEscape = (event) => {
      if (event.key === 'Escape') {
        close();
        return;
      }
      this.trapFocus(overlay, event);
    };
    document.addEventListener('keydown', onEscape);
    overlay.querySelector('.kos-dialog-close').addEventListener('click', close);
    overlay.querySelector('.js-close-quickview').addEventListener('click', close);
    overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });
    overlay.querySelector('.kos-dialog-close').focus();
  },

  updateGlobalCompareUI() {
    const allKos = AppStorage.getKosList();
    const validIds = new Set(allKos.map((kos) => kos.id));
    Array.from(this.globalCompareIds).forEach((id) => {
      if (!validIds.has(id)) this.globalCompareIds.delete(id);
    });

    let bar = document.getElementById('globalKosCompareBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'globalKosCompareBar';
      bar.className = 'compare-selection-bar global-compare-bar';
      bar.hidden = true;
      bar.innerHTML =
        '<div><strong><span data-global-compare-count>0</span> kos dipilih</strong>' +
        '<small>Pilih dua hingga tiga kos untuk dibandingkan.</small></div>' +
        '<div class="compare-selection-actions">' +
        '<button type="button" class="btn btn-outline btn-sm" data-global-compare-clear>Hapus pilihan</button>' +
        '<button type="button" class="btn btn-primary btn-sm" data-global-compare-open disabled>Bandingkan</button></div>';
      document.body.appendChild(bar);

      bar.querySelector('[data-global-compare-clear]').addEventListener('click', () => {
        this.globalCompareIds.clear();
        this.updateGlobalCompareUI();
      });
      bar.querySelector('[data-global-compare-open]').addEventListener('click', () => {
        this.openKosComparison(Array.from(this.globalCompareIds));
      });
    }

    const count = this.globalCompareIds.size;
    const kosById = new Map(allKos.map((kos) => [String(kos.id), kos]));
    bar.hidden = count === 0;
    bar.querySelector('[data-global-compare-count]').textContent = String(count);
    bar.querySelector('[data-global-compare-open]').disabled = count < 2;
    document.querySelectorAll('[data-compare-id]').forEach((button) => {
      const selected = this.globalCompareIds.has(button.dataset.compareId);
      const kos = kosById.get(button.dataset.compareId);
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
      if (kos) {
        const name = kos.nama || 'kos ini';
        button.setAttribute('aria-label', (selected ? 'Hapus ' : 'Tambahkan ') + name + (selected ? ' dari' : ' ke') + ' perbandingan');
        button.title = selected ? 'Hapus dari perbandingan' : 'Tambahkan ke perbandingan';
      }
      const label = button.querySelector('span');
      if (label && button.closest('#cariKosGrid') === null) {
        label.textContent = selected ? 'Dipilih' : 'Bandingkan';
      }
    });
  },

  toggleGlobalCompare(kosId) {
    const exists = this.globalCompareIds.has(kosId);
    if (exists) {
      this.globalCompareIds.delete(kosId);
    } else if (this.globalCompareIds.size < 3) {
      this.globalCompareIds.add(kosId);
    } else {
      this.showToast('Perbandingan dibatasi maksimal 3 kos.', true);
      return;
    }

    this.updateGlobalCompareUI();
    this.showToast(
      exists ? 'Kos dihapus dari pilihan perbandingan.' : 'Kos ditambahkan ke pilihan perbandingan.',
      false,
      'info'
    );
    return true;
  },

  openKosComparison(kosIds = []) {
    const allKos = AppStorage.getKosList();
    const selected = kosIds
      .slice(0, 3)
      .map((id) => allKos.find((kos) => kos.id === id))
      .filter(Boolean);

    if (selected.length < 2) {
      this.showToast('Pilih minimal dua kos untuk membandingkan.', true);
      return;
    }

    const previousFocus = document.activeElement;
    const rows = [
      ['Harga / bulan', (kos) => this.formatRupiah(kos.harga)],
      ['Wilayah', (kos) => kos.lokasi || '—'],
      ['Tipe', (kos) => kos.tipe || '—'],
      ['Jarak ke UNNES', (kos) => kos.jarakText || '—'],
      ['Kamar tersedia', (kos) => (Number(kos.kamarTersedia) || 0) + ' / ' + (Number(kos.totalKamar) || '—')],
      ['Fasilitas', (kos) => (kos.fasilitas || []).join(', ') || '—']
    ];

    const overlay = document.createElement('div');
    overlay.className = 'kos-compare-backdrop';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'globalKosCompareTitle');
    overlay.innerHTML =
      '<section class="kos-compare-dialog" tabindex="-1">' +
        '<header><div><p>Perbandingan kos</p><h2 id="globalKosCompareTitle">Bandingkan pilihanmu</h2></div>' +
        '<button type="button" class="kos-dialog-close" aria-label="Tutup perbandingan">×</button></header>' +
        '<div class="kos-compare-scroll"><table><thead><tr><th>Detail</th>' +
          selected.map((kos) => '<th>' + this.escapeHTML(kos.nama) + '</th>').join('') +
        '</tr></thead><tbody>' +
          rows.map((row) => '<tr><th>' + row[0] + '</th>' +
            selected.map((kos) => '<td>' + this.escapeHTML(row[1](kos)) + '</td>').join('') +
          '</tr>').join('') +
        '</tbody></table></div></section>';

    document.body.appendChild(overlay);
    document.body.classList.add('kos-dialog-open');
    this.refreshIcons();
    requestAnimationFrame(() => overlay.classList.add('open'));

    const close = () => {
      document.removeEventListener('keydown', onKey);
      overlay.classList.remove('open');
      window.setTimeout(() => {
        overlay.remove();
        document.body.classList.remove('kos-dialog-open');
        if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
      }, this.prefersReducedMotion() ? 0 : 180);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        close();
        return;
      }
      this.trapFocus(overlay, event);
    };

    document.addEventListener('keydown', onKey);
    overlay.querySelector('.kos-dialog-close').addEventListener('click', close);
    overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });
    overlay.querySelector('.kos-dialog-close').focus();
  },

  bindFavoriteButtons(container) {
    if (!container) return;
    if (container.id !== 'cariKosGrid') this.updateGlobalCompareUI();
    if (container.dataset.kosActionsBound === 'true') return;
    container.dataset.kosActionsBound = 'true';
    container.addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-fav-id]');
      if (favBtn) {
        e.stopPropagation();
        const kosId = favBtn.getAttribute('data-fav-id');
        const kos = AppStorage.getKosList().find((item) => String(item.id) === String(kosId));
        const kosName = kos && kos.nama ? kos.nama : 'kos ini';
        const added = FavoriteModule.toggle(kosId);
        document.querySelectorAll('[data-fav-id]').forEach((button) => {
          if (button.dataset.favId !== kosId) return;
          button.classList.toggle('active', added);
          button.setAttribute('aria-pressed', added ? 'true' : 'false');
          button.setAttribute('aria-label', (added ? 'Hapus ' : 'Simpan ') + kosName + (added ? ' dari' : ' ke') + ' favorit');
          button.title = added ? 'Hapus dari Favorit' : 'Tambahkan ke Favorit';
        });
        this.pulseControl(favBtn, 'is-heart-pop');
        this.showToast(
          added ? 'Kos ditambahkan ke daftar Favorit.' : 'Kos dihapus dari Favorit.'
        );
        return;
      }

      if (container.id !== 'cariKosGrid') {
        const quickViewButton = e.target.closest('[data-quickview-id]');
        if (quickViewButton) {
          e.stopPropagation();
          const kos = AppStorage.getKosList().find((item) => item.id === quickViewButton.dataset.quickviewId);
          if (kos) this.openKosQuickView(kos);
          return;
        }

        const compareButton = e.target.closest('[data-compare-id]');
        if (compareButton) {
          e.stopPropagation();
          if (this.toggleGlobalCompare(compareButton.dataset.compareId)) {
            this.pulseControl(compareButton, 'is-compare-pop');
          }
          return;
        }
      }

      if (e.target.closest('a, button')) return;
      const card = e.target.closest('.kos-card[data-kos-href]');
      if (card) {
        window.location.href = card.getAttribute('data-kos-href');
      }
    });
  }
};
