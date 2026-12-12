/**
 * Utilitas global, sanitasi HTML, tanggal lokal, dan renderer kartu kos.
 */
const KosUtils = {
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

  showToast(message, isError = false) {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${isError ? 'toast-error' : 'toast-success'}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `<i data-lucide="${isError ? 'alert-circle' : 'check-circle'}" width="18" height="18" aria-hidden="true"></i><span>${this.escapeHTML(message)}</span>`;
    container.appendChild(toast);
    this.refreshIcons();

    setTimeout(() => {
      toast.remove();
    }, 2800);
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
    const isFav = FavoriteModule.isFavorite(kos.id);
    const derivedStatus = this.deriveRoomStatus(kos.kamarTersedia);
    const tipeBadge = this.getTipeBadgeClass(kos.tipe);
    const statusBadge = this.getStatusBadgeClass(derivedStatus);
    const statusLabel =
      kos.kamarTersedia > 0
        ? `${this.escapeHTML(derivedStatus)} (${kos.kamarTersedia} kamar)`
        : 'Penuh';
    const facilitiesHtml = (kos.fasilitas || [])
      .slice(0, 4)
      .map((f) => `<span class="facility-chip">${this.escapeHTML(f)}</span>`)
      .join('');

    const safeId = encodeURIComponent(kos.id);
    const safeName = this.escapeHTML(kos.nama);
    const safeLokasi = this.escapeHTML(kos.lokasi);
    const safeJarak = this.escapeHTML(kos.jarakText);
    const safeFoto = this.escapeHTML(kos.foto);
    const rankBadge = options.rank
      ? `<span class="badge badge-rank">#${Number(options.rank)}</span>`
      : '';
    const sponsoredBadge = options.sponsored
      ? `<span class="badge badge-sponsored" title="Slot promosi berbayar">Iklan</span>`
      : '';

    return `
      <article class="kos-card${options.sponsored ? ' kos-card-sponsored' : ''}" data-kos-id="${this.escapeHTML(kos.id)}" data-kos-href="detail-kos.html?id=${safeId}">
        <div class="kos-card-media">
          <img src="${safeFoto}" alt="${safeName}" loading="lazy">
          <div class="kos-card-badges">
            ${rankBadge}
            ${sponsoredBadge}
            <span class="badge ${tipeBadge}">${this.escapeHTML(kos.tipe)}</span>
            <span class="badge ${statusBadge}">${statusLabel}</span>
          </div>
          <button
            type="button"
            class="kos-card-fav ${isFav ? 'active' : ''}"
            data-fav-id="${this.escapeHTML(kos.id)}"
            aria-label="Simpan ${safeName} ke favorit"
            aria-pressed="${isFav ? 'true' : 'false'}"
            title="Tambahkan ke Favorit"
          >
            <i data-lucide="heart" width="18" height="18" aria-hidden="true"></i>
          </button>
        </div>

        <div class="kos-card-body">
          <div class="kos-card-meta-top">
            <span class="kos-card-location">
              <i data-lucide="map-pin" width="14" height="14" aria-hidden="true"></i>
              ${safeLokasi}, Gunungpati
            </span>
            <span class="kos-card-rating">
              <i data-lucide="star" width="14" height="14" aria-hidden="true"></i>
              ${Number(kos.rating).toFixed(1)} (${Number(kos.jumlahUlasan) || 0})
            </span>
          </div>

          <h3 class="kos-card-title">${safeName}</h3>

          <div class="kos-card-distance">
            <i data-lucide="navigation" width="14" height="14" aria-hidden="true"></i>
            ${safeJarak}
          </div>

          <div class="kos-card-facilities">
            ${facilitiesHtml}
          </div>

          <div class="kos-card-footer">
            <div class="kos-card-price">
              ${this.formatRupiah(kos.harga)}<span>/bulan</span>
            </div>
            <a href="detail-kos.html?id=${safeId}" class="btn btn-primary btn-sm">
              Lihat Detail
            </a>
          </div>
        </div>
      </article>
    `;
  },

  /**
   * Mendelegasikan klik tombol favorit dan klik kartu untuk membuka detail.
   */
  bindFavoriteButtons(container) {
    if (!container) return;
    container.addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-fav-id]');
      if (favBtn) {
        e.stopPropagation();
        const kosId = favBtn.getAttribute('data-fav-id');
        const added = FavoriteModule.toggle(kosId);
        favBtn.classList.toggle('active', added);
        favBtn.setAttribute('aria-pressed', added ? 'true' : 'false');
        this.showToast(
          added ? 'Kos ditambahkan ke daftar Favorit.' : 'Kos dihapus dari Favorit.'
        );
        return;
      }

      if (e.target.closest('a, button')) return;
      const card = e.target.closest('.kos-card[data-kos-href]');
      if (card) {
        window.location.href = card.getAttribute('data-kos-href');
      }
    });
  }
};
