/**
 * Logika halaman Admin Kelola Kos & Tambah/Edit Kos
 * (admin/kelola-kos.html dan admin/tambah-kos.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModule.requireAdmin()) return;

  const MIN_PHOTOS = 2;
  const MAX_PHOTOS = 4;
  const MAX_FILE_SIZE_BYTES = 500 * 1024; // 500 KB per foto

  const tableBody = document.getElementById('kelolaKosTableBody');
  const kosForm = document.getElementById('kosForm');

  // ------------------------------------------------------------------------
  // 1. Halaman Kelola Kos (admin/kelola-kos.html)
  // ------------------------------------------------------------------------
  if (tableBody) {
    NavbarModule.renderAdminSidebar('kelola-kos');
    const countTitle = document.getElementById('kosCountTitle');
    const searchInput = document.getElementById('adminKosSearch');
    const resetDefaultBtn = document.getElementById('resetDefaultKosBtn');

    function renderKosTable() {
      const allKos = AppStorage.getKosList();
      const q = (searchInput.value || '').trim().toLowerCase();
      const filtered = allKos.filter(
        (k) =>
          !q ||
          k.nama.toLowerCase().includes(q) ||
          k.lokasi.toLowerCase().includes(q)
      );

      countTitle.textContent = `Daftar Kos (${filtered.length})`;

      if (filtered.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="5" style="text-align:center; color: var(--text-muted); padding: 28px;">
              Tidak ada data kos yang cocok.
            </td>
          </tr>
        `;
        return;
      }

      const ownersMap =
        typeof OwnerModule !== 'undefined'
          ? new Map(OwnerModule.listOwners().map((o) => [o.id, o]))
          : new Map();

      tableBody.innerHTML = filtered
        .map((k) => {
          const thumb = KosUtils.resolveAssetPath(k.foto, true);
          const safeId = KosUtils.escapeHTML(k.id);
          const photoCount = Array.isArray(k.galeri) && k.galeri.length > 0 ? k.galeri.length : 1;
          const linkedOwner = k.ownerId ? ownersMap.get(k.ownerId) : null;
          const ownerHint = linkedOwner
            ? `<div style="font-size:0.75rem; color:var(--blue); font-weight:600;">Pemilik: ${KosUtils.escapeHTML(linkedOwner.nama)}</div>`
            : '';
          return `
            <tr>
              <td>
                <div class="admin-kos-cell">
                  <img src="${KosUtils.escapeHTML(thumb)}" alt="${KosUtils.escapeHTML(k.nama)}" class="admin-kos-thumb">
                  <div>
                    <strong>${KosUtils.escapeHTML(k.nama)}</strong>
                    <div style="font-size:0.78rem; color:var(--text-muted);">${KosUtils.escapeHTML(k.jarakText)} &middot; ${photoCount} foto</div>
                    ${ownerHint}
                  </div>
                </div>
              </td>
              <td>
                <div>${KosUtils.escapeHTML(k.lokasi)}</div>
                <span class="badge ${KosUtils.getTipeBadgeClass(k.tipe)}" style="margin-top:4px;">${KosUtils.escapeHTML(k.tipe)}</span>
              </td>
              <td><strong>${KosUtils.formatRupiah(k.harga)}</strong></td>
              <td>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <input
                    type="number"
                    min="0"
                    max="${Number(k.totalKamar) || 10}"
                    class="form-control js-kamar-input"
                    data-kos-id="${safeId}"
                    value="${Number(k.kamarTersedia) || 0}"
                    style="width:72px; padding:6px 8px;"
                    aria-label="Jumlah kamar tersedia untuk ${KosUtils.escapeHTML(k.nama)}"
                  >
                  <span style="font-size:0.82rem; color:var(--text-secondary);">/ ${Number(k.totalKamar) || 10}</span>
                  <span class="badge ${KosUtils.getStatusBadgeClass(KosUtils.deriveRoomStatus(k.kamarTersedia))}">${KosUtils.escapeHTML(KosUtils.deriveRoomStatus(k.kamarTersedia))}</span>
                </div>
              </td>
              <td>
                <div class="admin-actions-cell" style="flex-wrap:wrap;">
                  <a href="tambah-kos.html?edit=${encodeURIComponent(k.id)}" class="btn btn-outline-primary btn-sm">
                    <i data-lucide="pencil" width="14" height="14" aria-hidden="true"></i> Edit
                  </a>
                  <a href="kelola-iklan.html?kos=${encodeURIComponent(k.id)}" class="btn btn-outline btn-sm" title="Jadikan Iklan Top 3">
                    <i data-lucide="megaphone" width="14" height="14" aria-hidden="true"></i> Iklan
                  </a>
                  <button type="button" class="btn btn-sm btn-danger-outline js-delete-kos" data-kos-id="${safeId}">
                    <i data-lucide="trash-2" width="14" height="14" aria-hidden="true"></i> Hapus
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      KosUtils.refreshIcons();
    }

    searchInput.addEventListener('input', renderKosTable);

    tableBody.addEventListener('change', (e) => {
      const kamarInp = e.target.closest('.js-kamar-input');
      if (!kamarInp) return;

      const kosId = kamarInp.getAttribute('data-kos-id');
      const currentList = AppStorage.getKosList();
      const target = currentList.find((k) => k.id === kosId);
      if (!target) return;

      const totalKamar = Number(target.totalKamar) || Math.max(Number(target.kamarTersedia) || 0, 5);
      const rawVal = Number(kamarInp.value);
      if (!Number.isFinite(rawVal) || rawVal < 0 || rawVal > totalKamar) {
        KosUtils.showToast(`Jumlah kamar harus antara 0 hingga ${totalKamar}.`, true);
        renderKosTable();
        return;
      }

      const count = Math.floor(rawVal);
      if (typeof OwnerModule !== 'undefined' && typeof OwnerModule.updateAvailability === 'function') {
        const res = OwnerModule.updateAvailability(
          kosId,
          { kamarTersedia: count, alasan: 'koreksi', catatan: 'Diubah dari halaman Kelola Kos (Admin)' },
          AuthModule.getCurrentUser()
        );
        if (!res.ok) {
          KosUtils.showToast(res.message || 'Gagal memperbarui ketersediaan kamar.', true);
          renderKosTable();
          return;
        }
      } else {
        const list = currentList.map((k) => {
          if (k.id !== kosId) return k;
          return {
            ...k,
            kamarTersedia: count,
            statusKamar: KosUtils.deriveRoomStatus(count)
          };
        });
        AppStorage.set(AppStorage.KEYS.KOS, list);
      }

      KosUtils.showToast('Ketersediaan kamar diperbarui.');
      renderKosTable();
    });

    tableBody.addEventListener('click', async (e) => {
      const delBtn = e.target.closest('.js-delete-kos');
      if (!delBtn) return;
      const kosId = delBtn.getAttribute('data-kos-id');
      const target = AppStorage.getKosList().find((k) => k.id === kosId);
      if (!target) return;

      const okConfirm = await KosUtils.confirmModal({
        title: `Hapus "${target.nama}"?`,
        message: 'Relasi akun pemilik dan iklan Top 3 yang terkait dengan kos ini akan dihapus. Riwayat pemesanan lama tetap tersimpan.',
        confirmText: 'Ya, Hapus Kos',
        cancelText: 'Batal',
        variant: 'danger',
        icon: 'trash-2'
      });
      if (!okConfirm) return;

      const updated = AppStorage.getKosList().filter((k) => k.id !== kosId);
      AppStorage.set(AppStorage.KEYS.KOS, updated);

      // Bersihkan iklan yang terkait dengan kos yang dihapus
      const ads = AppStorage.get(AppStorage.KEYS.ADS, []);
      if (Array.isArray(ads) && ads.some((a) => a.kosId === kosId)) {
        AppStorage.set(AppStorage.KEYS.ADS, ads.filter((a) => a.kosId !== kosId));
      }

      KosUtils.showToast('Data kos dan iklan terkait berhasil dihapus.');
      renderKosTable();
    });

    resetDefaultBtn.addEventListener('click', async () => {
      const okConfirm = await KosUtils.confirmModal({
        title: 'Reset Data Kos ke Default?',
        message: 'Kos tambahan/edit manual akan dikembalikan ke awal dan relasi pemilik dilepas. Akun pengguna, pemilik, booking, dan chat tidak dihapus.',
        confirmText: 'Ya, Reset Data',
        cancelText: 'Batal',
        variant: 'warning',
        icon: 'rotate-ccw'
      });
      if (!okConfirm) return;

      AppStorage.resetKosToDefault();
      KosUtils.showToast('Data kos dikembalikan ke data simulasi awal.');
      renderKosTable();
    });

    if (typeof AppSync !== 'undefined') {
      AppSync.onDataChange((key) => {
        if (key === AppStorage.KEYS.KOS || key === AppStorage.KEYS.USERS) {
          renderKosTable();
        }
      });
    }

    renderKosTable();
    KosUtils.refreshIcons();
    return;
  }

  // ------------------------------------------------------------------------
  // 2. Halaman Tambah / Edit Kos (admin/tambah-kos.html)
  // ------------------------------------------------------------------------
  if (kosForm) {
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    const isEdit = Boolean(editId);

    NavbarModule.renderAdminSidebar(isEdit ? 'kelola-kos' : 'tambah-kos');

    const titleEl = document.getElementById('formPageTitle');
    const subtitleEl = document.getElementById('formPageSubtitle');
    const submitBtn = document.getElementById('kosSubmitBtn');

    const namaInp = document.getElementById('kosNama');
    const lokasiSel = document.getElementById('kosLokasi');
    const tipeSel = document.getElementById('kosTipe');
    const hargaInp = document.getElementById('kosHarga');
    const totalKamarInp = document.getElementById('kosTotalKamar');
    const kamarInp = document.getElementById('kosKamar');
    const statusPreview = document.getElementById('kosStatusPreview');
    const jarakKmInp = document.getElementById('kosJarakKm');
    const jarakTextInp = document.getElementById('kosJarakText');
    const ownerSel = document.getElementById('kosOwnerSelect');
    const pemilikNamaInp = document.getElementById('kosPemilikNama');
    const pemilikTelpInp = document.getElementById('kosPemilikTelp');

    // Isi dropdown akun pemilik
    if (ownerSel && typeof OwnerModule !== 'undefined') {
      const owners = OwnerModule.listOwners();
      ownerSel.innerHTML =
        `<option value="">-- Belum dihubungkan ke akun --</option>` +
        owners
          .map(
            (o) =>
              `<option value="${KosUtils.escapeHTML(o.id)}">${KosUtils.escapeHTML(o.nama)} (${KosUtils.escapeHTML(o.email)})</option>`
          )
          .join('');

      ownerSel.addEventListener('change', () => {
        const picked = OwnerModule.getOwnerById(ownerSel.value);
        if (picked) {
          pemilikNamaInp.value = picked.nama;
          pemilikTelpInp.value = picked.whatsapp;
        }
      });
    }
    const alamatInp = document.getElementById('kosAlamat');

    const fotoUploadInp = document.getElementById('kosFotoUpload');
    const fotoPresetSel = document.getElementById('kosFotoPreset');
    const addPresetFotoBtn = document.getElementById('addPresetFotoBtn');
    const fotoCustomUrlInp = document.getElementById('kosFotoCustomUrl');
    const addUrlFotoBtn = document.getElementById('addUrlFotoBtn');
    const fotoErrorBox = document.getElementById('kosFotoError');
    const fotoCountBadge = document.getElementById('fotoCountBadge');
    const galleryGrid = document.getElementById('kosGalleryPreviewGrid');

    const jamAksesInp = document.getElementById('kosJamAkses');
    const deskripsiInp = document.getElementById('kosDeskripsi');

    function syncStatusPreview() {
      if (!statusPreview || !kamarInp) return;
      const status = KosUtils.deriveRoomStatus(Number(kamarInp.value) || 0);
      statusPreview.textContent = status;
      statusPreview.className = `badge ${KosUtils.getStatusBadgeClass(status)}`;
    }
    if (kamarInp) {
      kamarInp.addEventListener('input', syncStatusPreview);
      kamarInp.addEventListener('change', syncStatusPreview);
    }
    const peraturanInp = document.getElementById('kosPeraturan');
    const facilityCheckboxes = document.querySelectorAll('#adminFacilityGrid input[type="checkbox"]');

    // State daftar 2-4 foto: { src: string, label: string }
    let galleryItems = [];

    function showFotoError(msg) {
      fotoErrorBox.textContent = msg;
      fotoErrorBox.style.display = 'block';
    }

    function clearFotoError() {
      fotoErrorBox.style.display = 'none';
      fotoErrorBox.textContent = '';
    }

    function formatBytes(bytes) {
      if (!bytes) return '';
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    function renderGalleryPreview() {
      const count = galleryItems.length;
      fotoCountBadge.textContent = `${count} / ${MAX_PHOTOS} Foto`;
      fotoCountBadge.className = `badge ${count >= MIN_PHOTOS ? 'badge-available' : 'badge-limited'}`;

      if (count === 0) {
        galleryGrid.innerHTML = `
          <div class="admin-gallery-empty">
            Belum ada foto ditambahkan. Unggah atau pilih minimal <strong>${MIN_PHOTOS} foto</strong> (maks. ${MAX_PHOTOS} foto, maks. 500 KB/foto).
          </div>
        `;
        return;
      }

      galleryGrid.innerHTML = galleryItems
        .map((item, idx) => {
          const previewSrc = KosUtils.resolveAssetPath(item.src, true);
          return `
            <div class="admin-gallery-item">
              <div class="admin-gallery-thumb-wrap">
                <img src="${KosUtils.escapeHTML(previewSrc)}" alt="Pratinjau foto ${idx + 1}">
                ${idx === 0 ? '<span class="badge badge-available admin-gallery-primary-badge">Foto Utama</span>' : ''}
              </div>
              <div class="admin-gallery-meta">
                <span>Foto ${idx + 1} &middot; ${KosUtils.escapeHTML(item.label)}</span>
                <div class="admin-gallery-actions">
                  ${
                    idx > 0
                      ? `<button type="button" class="btn btn-outline-primary btn-sm js-make-primary" data-idx="${idx}">Jadikan Utama</button>`
                      : ''
                  }
                  <button type="button" class="btn btn-danger-outline btn-sm js-remove-photo" data-idx="${idx}">Hapus</button>
                </div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    function readFileAsOptimizedDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error(`Gagal membaca file "${file.name}".`));
        reader.onload = () => {
          const dataUrl = reader.result;
          if (file.type === 'image/svg+xml') {
            resolve(dataUrl);
            return;
          }

          const img = new Image();
          img.onerror = () => reject(new Error(`File "${file.name}" bukan gambar yang valid.`));
          img.onload = () => {
            const maxDim = 960;
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
              const ratio = Math.min(maxDim / width, maxDim / height);
              width = Math.round(width * ratio);
              height = Math.round(height * ratio);
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
            resolve(canvas.toDataURL(outputType, 0.78));
          };
          img.src = dataUrl;
        };
        reader.readAsDataURL(file);
      });
    }

    // Upload foto dari perangkat (validasi tipe, jumlah maks 4, dan ukuran maks 500 KB)
    fotoUploadInp.addEventListener('change', async () => {
      clearFotoError();
      const files = Array.from(fotoUploadInp.files || []);
      fotoUploadInp.value = '';
      if (files.length === 0) return;

      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
      const errors = [];

      for (const file of files) {
        if (galleryItems.length >= MAX_PHOTOS) {
          errors.push(`Maksimal ${MAX_PHOTOS} foto per kos. Sebagian file tidak ditambahkan.`);
          break;
        }
        if (!allowedTypes.includes(file.type)) {
          errors.push(`"${file.name}" ditolak (format harus JPG, PNG, WebP, atau SVG).`);
          continue;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
          errors.push(`"${file.name}" (${formatBytes(file.size)}) melebihi batas maksimal 500 KB per foto.`);
          continue;
        }

        try {
          const optimizedSrc = await readFileAsOptimizedDataUrl(file);
          galleryItems.push({
            src: optimizedSrc,
            label: formatBytes(file.size)
          });
        } catch (err) {
          errors.push(err.message);
        }
      }

      if (errors.length > 0) {
        showFotoError(errors.join(' '));
      }
      renderGalleryPreview();
    });

    // Tambah dari Ilustrasi Bawaan
    addPresetFotoBtn.addEventListener('click', () => {
      clearFotoError();
      if (galleryItems.length >= MAX_PHOTOS) {
        showFotoError(`Maksimal ${MAX_PHOTOS} foto per kos. Hapus salah satu foto terlebih dahulu.`);
        return;
      }
      const val = fotoPresetSel.value;
      if (galleryItems.some((item) => item.src === val)) {
        showFotoError('Ilustrasi tersebut sudah ada di galeri kos ini.');
        return;
      }
      const labelText = fotoPresetSel.options[fotoPresetSel.selectedIndex]?.text || 'Ilustrasi';
      galleryItems.push({ src: val, label: labelText });
      renderGalleryPreview();
    });

    // Tambah dari URL Eksternal
    addUrlFotoBtn.addEventListener('click', () => {
      clearFotoError();
      if (galleryItems.length >= MAX_PHOTOS) {
        showFotoError(`Maksimal ${MAX_PHOTOS} foto per kos. Hapus salah satu foto terlebih dahulu.`);
        return;
      }
      const url = fotoCustomUrlInp.value.trim();
      if (!/^https?:\/\/.+/i.test(url)) {
        showFotoError('Masukkan URL gambar yang valid (diawali http:// atau https://).');
        return;
      }
      if (galleryItems.some((item) => item.src === url)) {
        showFotoError('URL foto tersebut sudah ada di galeri.');
        return;
      }
      galleryItems.push({ src: url, label: 'URL Eksternal' });
      fotoCustomUrlInp.value = '';
      renderGalleryPreview();
    });

    // Aksi kartu galeri (Jadikan Utama / Hapus)
    galleryGrid.addEventListener('click', (e) => {
      const makePrimaryBtn = e.target.closest('.js-make-primary');
      if (makePrimaryBtn) {
        clearFotoError();
        const idx = Number(makePrimaryBtn.getAttribute('data-idx'));
        if (idx > 0 && idx < galleryItems.length) {
          const [picked] = galleryItems.splice(idx, 1);
          galleryItems.unshift(picked);
          renderGalleryPreview();
        }
        return;
      }

      const removeBtn = e.target.closest('.js-remove-photo');
      if (removeBtn) {
        clearFotoError();
        const idx = Number(removeBtn.getAttribute('data-idx'));
        galleryItems.splice(idx, 1);
        renderGalleryPreview();
      }
    });

    let existingItem = null;
    if (isEdit) {
      existingItem = AppStorage.getKosList().find((k) => k.id === editId);
      if (existingItem) {
        document.title = `Edit ${existingItem.nama} — Admin KosUNNES`;
        titleEl.textContent = `Edit Data: ${existingItem.nama}`;
        subtitleEl.textContent = 'Perbarui informasi, harga, 2-4 foto galeri, fasilitas, dan ketersediaan kamar.';
        submitBtn.innerHTML = '<i data-lucide="save" width="18" height="18" aria-hidden="true"></i> Simpan Perubahan';

        namaInp.value = existingItem.nama;
        lokasiSel.value = existingItem.lokasi;
        tipeSel.value = existingItem.tipe;
        hargaInp.value = existingItem.harga;
        if (totalKamarInp) totalKamarInp.value = Number(existingItem.totalKamar) || Math.max(Number(existingItem.kamarTersedia) || 0, 5);
        kamarInp.value = existingItem.kamarTersedia;
        syncStatusPreview();
        jarakKmInp.value = existingItem.jarakKm;
        jarakTextInp.value = existingItem.jarakText;
        if (ownerSel) ownerSel.value = existingItem.ownerId || '';
        pemilikNamaInp.value = existingItem.pemilik?.nama || '';
        pemilikTelpInp.value = existingItem.pemilik?.telepon || '';
        alamatInp.value = existingItem.alamat;
        jamAksesInp.value = existingItem.jamAkses || '24 Jam';
        deskripsiInp.value = existingItem.deskripsi;
        peraturanInp.value = (existingItem.peraturan || []).join('\n');

        facilityCheckboxes.forEach((cb) => {
          cb.checked = (existingItem.fasilitas || []).includes(cb.value);
        });

        const existingPhotos =
          Array.isArray(existingItem.galeri) && existingItem.galeri.length > 0
            ? existingItem.galeri
            : [existingItem.foto];
        galleryItems = existingPhotos.slice(0, MAX_PHOTOS).map((src) => ({
          src,
          label: src.startsWith('data:') ? 'Foto Tersimpan' : 'Aset Kos'
        }));
      }
    }

    renderGalleryPreview();

    kosForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearFotoError();

      if (galleryItems.length < MIN_PHOTOS || galleryItems.length > MAX_PHOTOS) {
        showFotoError(
          `Wajib menyertakan minimal ${MIN_PHOTOS} dan maksimal ${MAX_PHOTOS} foto kos agar fasilitas dan kondisi kamar terlihat oleh pengguna.`
        );
        fotoErrorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const selectedFacilities = Array.from(facilityCheckboxes)
        .filter((cb) => cb.checked)
        .map((cb) => cb.value);

      const rules = peraturanInp.value
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);

      const galeriUrls = galleryItems.map((item) => item.src);
      const primaryFoto = galeriUrls[0];
      const totalKamarCount = totalKamarInp ? Math.max(1, Number(totalKamarInp.value) || 1) : 10;
      const kamarCount = Math.max(0, Number(kamarInp.value) || 0);

      if (kamarCount > totalKamarCount) {
        showFotoError(`Jumlah kamar tersedia (${kamarCount}) tidak boleh melebihi total kapasitas kamar (${totalKamarCount}).`);
        if (kamarInp) kamarInp.focus();
        return;
      }

      const kosPayload = {
        id: existingItem ? existingItem.id : `kos-${Date.now()}`,
        nama: namaInp.value.trim(),
        lokasi: lokasiSel.value,
        alamat: alamatInp.value.trim(),
        jarakKm: Number(jarakKmInp.value) || 0.5,
        jarakText: jarakTextInp.value.trim(),
        tipe: tipeSel.value,
        harga: Number(hargaInp.value) || 500000,
        totalKamar: totalKamarCount,
        kamarTersedia: kamarCount,
        statusKamar: KosUtils.deriveRoomStatus(kamarCount),
        ownerId: ownerSel ? (ownerSel.value || null) : (existingItem ? (existingItem.ownerId || null) : null),
        rating: existingItem ? existingItem.rating : 5.0,
        jumlahUlasan: existingItem ? existingItem.jumlahUlasan : 0,
        fasilitas: selectedFacilities,
        fasilitasKamar: existingItem?.fasilitasKamar || selectedFacilities,
        fasilitasUmum: existingItem?.fasilitasUmum || selectedFacilities,
        peraturan: rules.length > 0 ? rules : ['Menjaga kebersihan dan ketertiban bersama.'],
        jamAkses: jamAksesInp.value.trim() || '24 Jam',
        pemilik: {
          nama: pemilikNamaInp.value.trim(),
          telepon: pemilikTelpInp.value.trim()
        },
        deskripsi: deskripsiInp.value.trim(),
        foto: primaryFoto,
        galeri: galeriUrls,
        reviews: existingItem?.reviews || []
      };

      const allKos = AppStorage.getKosList();
      const updatedList = existingItem
        ? allKos.map((k) => (k.id === existingItem.id ? kosPayload : k))
        : [kosPayload, ...allKos];

      const saved = AppStorage.set(AppStorage.KEYS.KOS, updatedList);
      if (!saved) {
        showFotoError(
          'Penyimpanan browser (localStorage) penuh. Kurangi ukuran/jumlah foto unggahan atau gunakan ilustrasi/URL.'
        );
        KosUtils.showToast('Gagal menyimpan data: memori browser penuh.', true);
        return;
      }

      KosUtils.showToast(
        existingItem ? 'Data kos berhasil diperbarui.' : 'Kos baru berhasil ditambahkan.'
      );

      setTimeout(() => {
        window.location.href = 'kelola-kos.html';
      }, 600);
    });

    KosUtils.refreshIcons();
  }
});
