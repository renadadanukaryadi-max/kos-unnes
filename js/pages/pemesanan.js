/**
 * Logika halaman Pemesanan Kos (pemesanan.html).
 * Alur 2 langkah: 1) Isi form -> 2) Tinjau & Konfirmasi -> Buat booking + buka WhatsApp Admin.
 * Wajib login sebagai akun mahasiswa.
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('cari');

  const container = document.getElementById('pemesananContainer');
  const params = new URLSearchParams(window.location.search);
  const paramId = params.get('id');
  const paramDurasi = params.get('durasi');

  const currentUser = AuthModule.getCurrentUser();

  // Wajib login sebagai mahasiswa
  if (!currentUser) {
    const loginParams = new URLSearchParams({ redirect: 'pemesanan' });
    if (paramId) loginParams.set('id', paramId);
    if (paramDurasi) loginParams.set('durasi', paramDurasi);
    const loginUrl = `login.html?${loginParams.toString()}`;

    container.innerHTML = `
      <div class="empty-state" style="margin: 32px 0 56px;">
        <div class="empty-state-icon"><i data-lucide="lock" width="26" height="26" aria-hidden="true"></i></div>
        <h3>Masuk terlebih dahulu untuk memesan</h3>
        <p>Pemesanan kos memerlukan akun mahasiswa agar riwayat pesanan dan konfirmasi ke Admin tercatat dengan aman.</p>
        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
          <a href="${KosUtils.escapeHTML(loginUrl)}" class="btn btn-primary">Masuk Akun</a>
          <a href="register.html" class="btn btn-outline">Daftar Akun Baru</a>
        </div>
      </div>
    `;
    KosUtils.refreshIcons();
    return;
  }

  if (currentUser.role !== 'student') {
    container.innerHTML = `
      <div class="empty-state" style="margin: 32px 0 56px;">
        <div class="empty-state-icon"><i data-lucide="shield-alert" width="26" height="26" aria-hidden="true"></i></div>
        <h3>Akun ${KosUtils.escapeHTML(currentUser.role)} tidak dapat memesan kos</h3>
        <p>Silakan gunakan akun mahasiswa untuk melakukan pemesanan kamar.</p>
        <a href="${currentUser.role === 'admin' ? 'admin/dashboard.html' : 'pemilik/dashboard.html'}" class="btn btn-primary btn-sm">
          Kembali ke Panel
        </a>
      </div>
    `;
    KosUtils.refreshIcons();
    return;
  }

  const form = document.getElementById('bookingForm');
  const errorBox = document.getElementById('bookingError');
  const guestBanner = document.getElementById('guestAuthBanner');

  const kosSelect = document.getElementById('bookingKosSelect');
  const namaInput = document.getElementById('bookingNama');
  const waInput = document.getElementById('bookingWa');
  const emailInput = document.getElementById('bookingEmail');
  const tanggalInput = document.getElementById('bookingTanggal');
  const durasiSelect = document.getElementById('bookingDurasi');
  const catatanInput = document.getElementById('bookingCatatan');

  const previewEl = document.getElementById('summaryKosPreview');
  const sumNamaKos = document.getElementById('sumNamaKos');
  const sumNamaPemesan = document.getElementById('sumNamaPemesan');
  const sumWhatsapp = document.getElementById('sumWhatsapp');
  const sumEmail = document.getElementById('sumEmail');
  const sumHargaSewa = document.getElementById('sumHargaSewa');
  const sumTanggalMulai = document.getElementById('sumTanggalMulai');
  const sumDurasi = document.getElementById('sumDurasi');
  const sumTotalBiaya = document.getElementById('sumTotalBiaya');

  let availableKos = AppStorage.getKosList().filter((k) => Number(k.kamarTersedia) > 0);

  if (availableKos.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="margin: 32px 0 56px;">
        <div class="empty-state-icon"><i data-lucide="calendar-x" width="26" height="26" aria-hidden="true"></i></div>
        <h3>Semua kamar sedang penuh</h3>
        <p>Saat ini belum ada kamar kosong yang tersedia untuk dipesan.</p>
        <a href="cari-kos.html" class="btn btn-primary btn-sm">Kembali ke Cari Kos</a>
      </div>
    `;
    KosUtils.refreshIcons();
    return;
  }

  function refreshAvailableKosOptions() {
    const allKos = AppStorage.getKosList();
    const previousId = kosSelect.value || paramId || '';
    availableKos = allKos.filter((kos) => Number(kos.kamarTersedia) > 0);
    const options = [
      '<option value="" disabled>Pilih kos yang masih tersedia</option>',
      ...availableKos.map((kos) =>
        '<option value="' + KosUtils.escapeHTML(kos.id) + '">' +
          KosUtils.escapeHTML(kos.nama) + ' — ' + KosUtils.escapeHTML(kos.lokasi) +
          ' (' + KosUtils.formatRupiah(kos.harga) + '/bln, sisa ' + Number(kos.kamarTersedia) + ')' +
        '</option>'
      )
    ];

    const previousKos = allKos.find((kos) => kos.id === previousId);
    const previousStillAvailable = availableKos.some((kos) => kos.id === previousId);
    if (previousId && previousKos && !previousStillAvailable) {
      options.splice(1, 0,
        '<option value="' + KosUtils.escapeHTML(previousKos.id) + '" disabled>' +
        KosUtils.escapeHTML(previousKos.nama) + ' — saat ini penuh' +
        '</option>'
      );
    }

    kosSelect.innerHTML = options.join('');
    if (previousStillAvailable) kosSelect.value = previousId;
    else if (previousKos && !previousStillAvailable) kosSelect.value = previousId;
    else if (availableKos.length) kosSelect.value = availableKos[0].id;
    else kosSelect.value = '';

    if (availableKos.length === 0) {
      showError('Semua kamar sedang penuh. Pesanan belum dapat dibuat; silakan cek kembali nanti.');
    } else if (previousKos && !previousStillAvailable) {
      showError('Kos yang sebelumnya dipilih baru saja penuh. Pilih kos lain yang masih tersedia.');
    } else {
      clearError();
    }
    updateSummary();
  }

  refreshAvailableKosOptions();

  if (!availableKos.length) {
    KosUtils.refreshIcons();
    return;
  }
  if (paramDurasi && ['1', '3', '6', '12'].includes(paramDurasi)) {
    durasiSelect.value = paramDurasi;
  }

  tanggalInput.min = KosUtils.getLocalDateString(0);
  tanggalInput.value = KosUtils.getLocalDateString(1);

  namaInput.value = currentUser.nama || '';
  waInput.value = currentUser.whatsapp || '';
  emailInput.value = currentUser.email || '';
  if (guestBanner) guestBanner.style.display = 'none';

  const originalLayout = container.querySelector('.booking-layout');
  const stepperEl = document.getElementById('bookingStepper');
  const stepperFillEl = document.getElementById('stepperProgressFill');
  let reviewCardEl = null;

  function setStep(stepNumber) {
    if (!stepperEl) return;
    stepperEl.querySelectorAll('.stepper-step').forEach((stepEl) => {
      const n = Number(stepEl.getAttribute('data-step'));
      const isCurrent = n === stepNumber;
      stepEl.classList.remove('active', 'done');
      if (n < stepNumber) stepEl.classList.add('done');
      else if (isCurrent) stepEl.classList.add('active');
      if (isCurrent) stepEl.setAttribute('aria-current', 'step');
      else stepEl.removeAttribute('aria-current');
    });
    if (stepperFillEl) {
      const pct = stepNumber === 1 ? 33 : stepNumber === 2 ? 67 : 100;
      stepperFillEl.style.width = `${pct}%`;
    }
  }

  function setFieldValidation(inputEl, feedbackId, message) {
    const field = inputEl ? inputEl.closest('.form-field') : null;
    const fb = document.getElementById(feedbackId);
    if (!field) return true;
    if (message) {
      field.classList.remove('is-valid');
      field.classList.add('is-invalid');
      if (fb) fb.textContent = message;
      return false;
    }
    field.classList.remove('is-invalid');
    if (String(inputEl.value || '').trim()) {
      field.classList.add('is-valid');
    } else {
      field.classList.remove('is-valid');
    }
    if (fb) fb.textContent = '';
    return true;
  }

  function validateSingleField(el) {
    if (el === namaInput) {
      return setFieldValidation(
        namaInput,
        'feedbackNama',
        namaInput.value.trim().length >= 2 ? '' : 'Nama lengkap minimal 2 karakter.'
      );
    }
    if (el === waInput) {
      return setFieldValidation(
        waInput,
        'feedbackWa',
        KosUtils.validateWhatsApp(waInput.value)
          ? ''
          : 'Gunakan nomor WhatsApp valid (08xx / +628xx, 10–14 digit).'
      );
    }
    if (el === emailInput) {
      return setFieldValidation(
        emailInput,
        'feedbackEmail',
        AuthModule.isValidEmail(emailInput.value) ? '' : 'Masukkan alamat email yang valid.'
      );
    }
    if (el === tanggalInput) {
      const today = KosUtils.getLocalDateString(0);
      return setFieldValidation(
        tanggalInput,
        'feedbackTanggal',
        tanggalInput.value && tanggalInput.value >= today
          ? ''
          : 'Tanggal mulai sewa tidak boleh di masa lalu.'
      );
    }
    return true;
  }

  function getSelectedKos() {
    return AppStorage.getKosList().find(
      (kos) => kos.id === kosSelect.value && Number(kos.kamarTersedia) > 0
    ) || null;
  }

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.style.display = 'block';
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function clearError() {
    if (!errorBox) return;
    errorBox.style.display = 'none';
  }

  function updateSummary() {
    const kos = getSelectedKos();
    if (!kos) {
      previewEl.innerHTML = '<div class="summary-selection-empty">Pilih kos yang masih memiliki kamar tersedia.</div>';
      sumNamaKos.textContent = '-';
      sumNamaPemesan.textContent = namaInput.value.trim() || '-';
      if (sumWhatsapp) sumWhatsapp.textContent = waInput.value.trim() || '-';
      if (sumEmail) sumEmail.textContent = emailInput.value.trim() || '-';
      sumHargaSewa.textContent = '-';
      sumTanggalMulai.textContent = tanggalInput.value || '-';
      sumDurasi.textContent = (Number(durasiSelect.value) || 1) + ' Bulan';
      sumTotalBiaya.textContent = '-';
      return;
    }

    const durasi = Number(durasiSelect.value) || 1;
    const total = kos.harga * durasi;

    previewEl.innerHTML = `
      <img src="${KosUtils.escapeHTML(kos.foto)}" alt="${KosUtils.escapeHTML(kos.nama)}">
      <div>
        <div style="font-weight: 700; font-size: 0.98rem;">${KosUtils.escapeHTML(kos.nama)}</div>
        <div style="font-size: 0.84rem; color: var(--text-secondary);">${KosUtils.escapeHTML(kos.lokasi)}, Gunungpati &middot; Kos ${KosUtils.escapeHTML(kos.tipe)}</div>
      </div>
    `;

    sumNamaKos.textContent = kos.nama;
    sumNamaPemesan.textContent = namaInput.value.trim() || '-';
    if (sumWhatsapp) sumWhatsapp.textContent = waInput.value.trim() || '-';
    if (sumEmail) sumEmail.textContent = emailInput.value.trim() || '-';
    sumHargaSewa.textContent = KosUtils.formatRupiah(kos.harga);
    sumTanggalMulai.textContent = tanggalInput.value || '-';
    sumDurasi.textContent = `${durasi} Bulan`;
    sumTotalBiaya.textContent = KosUtils.formatRupiah(total);
  }

  [kosSelect, namaInput, waInput, emailInput, tanggalInput, durasiSelect].forEach((el) => {
    el.addEventListener('input', () => {
      clearError();
      if ([namaInput, waInput, emailInput, tanggalInput].includes(el)) {
        validateSingleField(el);
      }
      updateSummary();
    });
    el.addEventListener('change', () => {
      clearError();
      if ([namaInput, waInput, emailInput, tanggalInput].includes(el)) {
        validateSingleField(el);
      }
      updateSummary();
    });
    el.addEventListener('blur', () => {
      if ([namaInput, waInput, emailInput, tanggalInput].includes(el)) {
        validateSingleField(el);
      }
    });
  });

  function renderSuccessScreen(booking, waLink) {
    setStep(3);
    if (originalLayout) originalLayout.style.display = 'none';
    if (reviewCardEl) reviewCardEl.remove();

    const successEl = document.createElement('div');
    successEl.className = 'booking-success-card kos-card-animate';
    successEl.innerHTML = `
        <div class="booking-success-icon">
          <i data-lucide="clock" width="34" height="34" aria-hidden="true"></i>
        </div>
        <h2 style="font-size: 1.5rem; margin-bottom: 8px;">Menunggu ACC Admin</h2>
        <p style="color: var(--text-secondary); margin-bottom: 22px;">
          Pesanan Anda untuk <strong>${KosUtils.escapeHTML(booking.namaKos)}</strong> dengan kode <strong>${KosUtils.escapeHTML(booking.id)}</strong> telah tersimpan. Silakan kirim pesan konfirmasi ke WhatsApp Admin bila tab belum terbuka otomatis.
        </p>

        <div class="booking-note" style="text-align:left; margin-top:0; margin-bottom:18px;">
          <strong>3 Langkah Berikutnya:</strong>
          <ol style="list-style: decimal; padding-left: 20px; margin-top: 6px; font-size:0.88rem;">
            <li>Kirim pesan konfirmasi pesanan ke WhatsApp Admin KosUNNES.</li>
            <li>Admin memeriksa ketersediaan kamar dan melakukan ACC melalui WhatsApp.</li>
            <li>Status pesanan Anda di halaman Riwayat otomatis berubah menjadi <strong>Dikonfirmasi</strong>.</li>
          </ol>
        </div>

        <div class="summary-rows" style="text-align:left; background: var(--bg-body); padding: 18px; border-radius: var(--radius-md); margin-bottom: 24px;">
          <div class="summary-row"><span>Kode Pesanan</span><strong>${KosUtils.escapeHTML(booking.id)}</strong></div>
          <div class="summary-row"><span>Nama Pemesan</span><strong>${KosUtils.escapeHTML(booking.namaPemesan)}</strong></div>
          <div class="summary-row"><span>Nomor WhatsApp</span><strong>${KosUtils.escapeHTML(booking.whatsapp)}</strong></div>
          <div class="summary-row"><span>Email</span><strong>${KosUtils.escapeHTML(booking.email)}</strong></div>
          <div class="summary-row"><span>Tanggal Mulai</span><strong>${KosUtils.escapeHTML(booking.tanggalMulai)}</strong></div>
          <div class="summary-row"><span>Durasi Sewa</span><strong>${booking.durasi} Bulan</strong></div>
          <div class="summary-row"><span>Total Estimasi</span><strong>${KosUtils.formatRupiah(booking.totalBiaya)}</strong></div>
          <div class="summary-row"><span>Status</span><span class="badge badge-limited">${KosUtils.escapeHTML(booking.status)}</span></div>
        </div>

        <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
          <a href="${KosUtils.escapeHTML(waLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent">
            <i data-lucide="message-circle" width="17" height="17" aria-hidden="true"></i> Buka WhatsApp Admin Lagi
          </a>
          <a href="chat.html?kos=${encodeURIComponent(booking.kosId)}" class="btn btn-outline-primary">
            <i data-lucide="message-square" width="17" height="17" aria-hidden="true"></i> Chat dengan Admin
          </a>
          <a href="riwayat.html" class="btn btn-primary">Riwayat Pemesanan</a>
        </div>
    `;
    container.appendChild(successEl);
    KosUtils.refreshIcons();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function showReviewStep(kos, draft) {
    setStep(2);
    if (originalLayout) originalLayout.style.display = 'none';
    if (reviewCardEl) reviewCardEl.remove();

    const durasiBulan = Number(draft.durasi) || 1;
    const total = kos.harga * durasiBulan;

    reviewCardEl = document.createElement('div');
    reviewCardEl.className = 'booking-success-card kos-card-animate';
    reviewCardEl.style.textAlign = 'left';
    reviewCardEl.innerHTML = `
      <div style="margin-bottom: 18px;">
        <span class="badge badge-putra" style="margin-bottom: 8px;">Langkah 2 dari 2</span>
        <h2 style="font-size: 1.4rem; margin-bottom: 4px;">Tinjau &amp; Konfirmasi ke Admin</h2>
        <p style="color: var(--text-secondary); font-size: 0.92rem;">
          Pastikan seluruh data pemesanan sudah benar sebelum mengirim konfirmasi ke WhatsApp Admin KosUNNES.
        </p>
      </div>

      <div id="reviewErrorBox" class="auth-error" style="display:none; margin-bottom:14px;"></div>

      <div class="booking-note" style="margin-top:0; margin-bottom:18px;">
        <strong>Alur konfirmasi 3 langkah:</strong> Data pesanan disimpan &rarr; WhatsApp Admin terbuka dengan rincian otomatis &rarr; Admin ACC pesanan &amp; stok kamar diperbarui.
      </div>

      <div class="summary-rows" style="background: var(--bg-body); padding: 18px; border-radius: var(--radius-md); margin-bottom: 22px;">
        <div class="summary-row"><span>Kos</span><strong>${KosUtils.escapeHTML(kos.nama)} (${KosUtils.escapeHTML(kos.lokasi)})</strong></div>
        <div class="summary-row"><span>Pemilik / Pengelola</span><strong>${KosUtils.escapeHTML(kos.pemilik?.nama || '-')}</strong></div>
        <div class="summary-row"><span>Harga Sewa / Bulan</span><strong>${KosUtils.formatRupiah(kos.harga)}</strong></div>
        <div class="summary-row"><span>Nama Pemesan</span><strong>${KosUtils.escapeHTML(draft.namaPemesan)}</strong></div>
        <div class="summary-row"><span>WhatsApp</span><strong>${KosUtils.escapeHTML(draft.whatsapp)}</strong></div>
        <div class="summary-row"><span>Email</span><strong>${KosUtils.escapeHTML(draft.email)}</strong></div>
        <div class="summary-row"><span>Tanggal Mulai Sewa</span><strong>${KosUtils.escapeHTML(draft.tanggalMulai)}</strong></div>
        <div class="summary-row"><span>Durasi Sewa</span><strong>${durasiBulan} Bulan</strong></div>
        <div class="summary-row"><span>Catatan</span><strong>${KosUtils.escapeHTML(draft.catatan || '-')}</strong></div>
        <div class="summary-row" style="border-top:1px solid var(--border-color); padding-top:10px; margin-top:6px;">
          <span>Total Estimasi</span>
          <strong style="font-size:1.15rem; color:var(--deep-blue);">${KosUtils.formatRupiah(total)}</strong>
        </div>
      </div>

      <div style="display:flex; gap:12px; flex-wrap:wrap; justify-content:flex-end;">
        <button type="button" id="backToEditBtn" class="btn btn-outline btn-lg">Ubah Data</button>
        <button type="button" id="confirmToWaBtn" class="btn btn-accent btn-lg">
          <i data-lucide="message-circle" width="18" height="18" aria-hidden="true"></i>
          Konfirmasi &amp; Kirim ke Admin via WhatsApp
        </button>
      </div>
    `;

    container.appendChild(reviewCardEl);
    KosUtils.refreshIcons();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    document.getElementById('backToEditBtn').addEventListener('click', () => {
      setStep(1);
      reviewCardEl.remove();
      reviewCardEl = null;
      if (originalLayout) originalLayout.style.display = '';
    });

    const confirmBtn = document.getElementById('confirmToWaBtn');
    confirmBtn.addEventListener('click', () => {
      const reviewErr = document.getElementById('reviewErrorBox');
      reviewErr.style.display = 'none';
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span> Menyimpan Pesanan...';

      const freshKos = AppStorage.getKosList().find((item) => item.id === kos.id);
      if (!freshKos || Number(freshKos.kamarTersedia) <= 0) {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = '<i data-lucide="message-circle" width="18" height="18" aria-hidden="true"></i> Konfirmasi &amp; Kirim ke Admin via WhatsApp';
        KosUtils.refreshIcons();
        reviewErr.textContent = 'Kamar pada kos ini baru saja penuh. Kembali dan pilih kos lain yang masih tersedia.';
        reviewErr.style.display = 'block';
        return;
      }
      if (Number(freshKos.harga) !== Number(kos.harga)) {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = '<i data-lucide="message-circle" width="18" height="18" aria-hidden="true"></i> Konfirmasi &amp; Kirim ke Admin via WhatsApp';
        KosUtils.refreshIcons();
        reviewErr.textContent = 'Harga kos berubah sejak ringkasan dibuat. Kembali ke data pemesanan untuk meninjau estimasi terbaru.';
        reviewErr.style.display = 'block';
        return;
      }

      const res = BookingModule.create(
        {
          kos: freshKos,
          namaPemesan: draft.namaPemesan,
          whatsapp: draft.whatsapp,
          email: draft.email,
          tanggalMulai: draft.tanggalMulai,
          durasi: draft.durasi,
          catatan: draft.catatan
        },
        currentUser
      );

      if (!res.ok) {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = '<i data-lucide="message-circle" width="18" height="18" aria-hidden="true"></i> Konfirmasi &amp; Kirim ke Admin via WhatsApp';
        KosUtils.refreshIcons();
        reviewErr.textContent = res.message;
        reviewErr.style.display = 'block';
        return;
      }

      const booking = res.booking;
      const adminWa = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.ADMIN_WA) || '6281200001001';
      const waMsg = BookingModule.buildAdminWaMessage(booking);
      const waLink = KosUtils.buildWaLink(adminWa, waMsg);

      // Buka WhatsApp admin dalam handler klik yang sama agar tidak diblokir popup blocker
      window.open(waLink, '_blank', 'noopener,noreferrer');

      KosUtils.showToast('Pesanan disimpan. Melanjutkan ke WhatsApp Admin...');
      renderSuccessScreen(booking, waLink);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearError();

    const fieldsToCheck = [namaInput, waInput, emailInput, tanggalInput];
    let firstInvalid = null;
    fieldsToCheck.forEach((f) => {
      const ok = validateSingleField(f);
      if (!ok && !firstInvalid) firstInvalid = f;
    });

    if (firstInvalid) {
      showError('Mohon periksa kembali kolom yang ditandai merah sebelum melanjutkan.');
      firstInvalid.focus();
      return;
    }

    const kos = getSelectedKos();
    if (!kos) {
      showError('Kos yang dipilih tidak lagi tersedia. Pilih kos dengan kamar kosong sebelum melanjutkan.');
      kosSelect.focus();
      return;
    }

    showReviewStep(kos, {
      namaPemesan: namaInput.value.trim(),
      whatsapp: waInput.value.trim(),
      email: emailInput.value.trim(),
      tanggalMulai: tanggalInput.value,
      durasi: durasiSelect.value,
      catatan: catatanInput.value.trim()
    });
  });

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.KOS) refreshAvailableKosOptions();
    });
  }

  updateSummary();
  KosUtils.refreshIcons();
});
