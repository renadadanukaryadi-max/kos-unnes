/**
 * Logika halaman Simulasi Pemesanan Kos (pemesanan.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('cari');

  const container = document.getElementById('pemesananContainer');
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

  const allKos = AppStorage.getKosList();
  const availableKos = allKos.filter((k) => k.kamarTersedia > 0);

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

  kosSelect.innerHTML = availableKos
    .map(
      (k) =>
        `<option value="${KosUtils.escapeHTML(k.id)}">${KosUtils.escapeHTML(k.nama)} — ${KosUtils.escapeHTML(k.lokasi)} (${KosUtils.formatRupiah(k.harga)}/bln, sisa ${k.kamarTersedia})</option>`
    )
    .join('');

  // Pre-fill dari query string
  const params = new URLSearchParams(window.location.search);
  const paramId = params.get('id');
  const paramDurasi = params.get('durasi');

  if (paramId && availableKos.some((k) => k.id === paramId)) {
    kosSelect.value = paramId;
  }
  if (paramDurasi && ['1', '3', '6', '12'].includes(paramDurasi)) {
    durasiSelect.value = paramDurasi;
  }

  // Tanggal lokal (min hari ini, default besok)
  tanggalInput.min = KosUtils.getLocalDateString(0);
  tanggalInput.value = KosUtils.getLocalDateString(1);

  const currentUser = AuthModule.getCurrentUser();
  if (currentUser) {
    namaInput.value = currentUser.nama || '';
    waInput.value = currentUser.whatsapp || '';
    emailInput.value = currentUser.email || '';
    if (guestBanner) guestBanner.style.display = 'none';
  } else if (guestBanner) {
    guestBanner.style.display = 'flex';
  }

  function getSelectedKos() {
    return availableKos.find((k) => k.id === kosSelect.value) || availableKos[0];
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
    if (!kos) return;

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
      updateSummary();
    });
    el.addEventListener('change', () => {
      clearError();
      updateSummary();
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearError();

    if (!KosUtils.validateWhatsApp(waInput.value)) {
      showError('Format nomor WhatsApp tidak valid. Gunakan awalan 08 atau +628 (10-14 digit).');
      waInput.focus();
      return;
    }

    const kos = getSelectedKos();
    if (!kos) return;

    const res = BookingModule.create({
      kos,
      namaPemesan: namaInput.value,
      whatsapp: waInput.value,
      email: emailInput.value,
      tanggalMulai: tanggalInput.value,
      durasi: durasiSelect.value,
      catatan: catatanInput.value
    });

    if (!res.ok) {
      showError(res.message);
      return;
    }

    const booking = res.booking;
    container.innerHTML = `
      <div class="booking-success-card">
        <div class="booking-success-icon">
          <i data-lucide="check-circle-2" width="34" height="34" aria-hidden="true"></i>
        </div>
        <h2 style="font-size: 1.5rem; margin-bottom: 8px;">Pemesanan Berhasil Disimulasikan!</h2>
        <p style="color: var(--text-secondary); margin-bottom: 22px;">
          Pesanan Anda untuk <strong>${KosUtils.escapeHTML(booking.namaKos)}</strong> dengan kode <strong>${KosUtils.escapeHTML(booking.id)}</strong> telah tersimpan dalam riwayat simulasi.
        </p>

        <div class="summary-rows" style="text-align:left; background: var(--bg-body); padding: 18px; border-radius: var(--radius-md); margin-bottom: 24px;">
          <div class="summary-row"><span>Nama Pemesan</span><strong>${KosUtils.escapeHTML(booking.namaPemesan)}</strong></div>
          <div class="summary-row"><span>Nomor WhatsApp</span><strong>${KosUtils.escapeHTML(booking.whatsapp)}</strong></div>
          <div class="summary-row"><span>Email</span><strong>${KosUtils.escapeHTML(booking.email)}</strong></div>
          <div class="summary-row"><span>Tanggal Mulai</span><strong>${KosUtils.escapeHTML(booking.tanggalMulai)}</strong></div>
          <div class="summary-row"><span>Durasi Sewa</span><strong>${booking.durasi} Bulan</strong></div>
          <div class="summary-row"><span>Total Estimasi</span><strong>${KosUtils.formatRupiah(booking.totalBiaya)}</strong></div>
          <div class="summary-row"><span>Status</span><span class="badge badge-limited">${KosUtils.escapeHTML(booking.status)}</span></div>
        </div>

        <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
          <a href="riwayat.html" class="btn btn-primary">Lihat Riwayat Pemesanan</a>
          <a href="cari-kos.html" class="btn btn-outline">Cari Kos Lain</a>
        </div>
      </div>
    `;

    KosUtils.showToast('Pemesanan berhasil disimulasikan!');
    KosUtils.refreshIcons();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  updateSummary();
  KosUtils.refreshIcons();
});
