/**
 * Logika halaman Admin Kelola Pemilik Kos (admin/kelola-pemilik.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModule.requireRole(['admin'], '../login.html?redirect=admin')) return;

  NavbarModule.renderAdminSidebar('kelola-pemilik');
  const currentAdmin = AuthModule.getCurrentUser();

  const toggleFormBtn = document.getElementById('toggleOwnerFormBtn');
  const formCard = document.getElementById('ownerFormCard');
  const formTitle = document.getElementById('ownerFormTitle');
  const ownerForm = document.getElementById('ownerForm');
  const cancelFormBtn = document.getElementById('cancelOwnerFormBtn');
  const formError = document.getElementById('ownerFormError');

  const editIdInp = document.getElementById('ownerEditId');
  const namaInp = document.getElementById('ownerNama');
  const emailInp = document.getElementById('ownerEmail');
  const waInp = document.getElementById('ownerWhatsapp');
  const passField = document.getElementById('ownerPasswordField');
  const passInp = document.getElementById('ownerPassword');
  const genPassBtn = document.getElementById('generatePassBtn');
  const kosCheckboxesWrap = document.getElementById('ownerKosCheckboxes');

  const credentialCard = document.getElementById('credentialCard');
  const credentialTitle = document.getElementById('credentialCardTitle');
  const credentialContent = document.getElementById('credentialContent');
  const closeCredentialBtn = document.getElementById('closeCredentialBtn');
  const copyCredentialBtn = document.getElementById('copyCredentialBtn');
  const sendCredentialWaBtn = document.getElementById('sendCredentialWaBtn');

  const searchInput = document.getElementById('ownerSearchInput');
  const countTitle = document.getElementById('ownerCountTitle');
  const tableBody = document.getElementById('kelolaPemilikBody');

  let lastCredentialText = '';

  function showFormError(msg) {
    formError.textContent = msg;
    formError.style.display = 'block';
  }

  function clearFormError() {
    formError.textContent = '';
    formError.style.display = 'none';
  }

  function getLoginUrl() {
    try {
      return new URL('../login.html', window.location.href).href;
    } catch (err) {
      return 'login.html';
    }
  }

  function showCredentialsOnce({ title, owner, password }) {
    const loginUrl = getLoginUrl();
    const message = [
      `Halo ${owner.nama}, akun Pemilik Kos Anda di KosUNNES sudah siap.`,
      '',
      `Email    : ${owner.email}`,
      `Password : ${password}`,
      `Link Login: ${loginUrl}`,
      '',
      'Silakan masuk untuk mengelola ketersediaan kamar offline kos Anda.'
    ].join('\n');

    lastCredentialText = `Email: ${owner.email}\nPassword: ${password}\nLogin: ${loginUrl}`;
    credentialTitle.textContent = title;
    credentialContent.innerHTML = `
      <div><strong>Nama:</strong> ${KosUtils.escapeHTML(owner.nama)}</div>
      <div><strong>Email:</strong> <code>${KosUtils.escapeHTML(owner.email)}</code></div>
      <div><strong>Password Awal:</strong> <code>${KosUtils.escapeHTML(password)}</code></div>
      <div><strong>Link Login:</strong> <a href="../login.html" class="text-primary">${KosUtils.escapeHTML(loginUrl)}</a></div>
    `;
    sendCredentialWaBtn.href = KosUtils.buildWaLink(owner.whatsapp, message);
    credentialCard.style.display = 'block';
    credentialCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    KosUtils.refreshIcons();
  }

  function renderKosCheckboxes(editingOwnerId = null) {
    const allKos = AppStorage.getKosList();
    const ownersMap = new Map(OwnerModule.listOwners().map((o) => [o.id, o]));

    if (allKos.length === 0) {
      kosCheckboxesWrap.innerHTML = '<div style="color:var(--text-muted); font-size:0.86rem;">Belum ada data kos.</div>';
      return;
    }

    kosCheckboxesWrap.innerHTML = allKos
      .map((k) => {
        const checked = editingOwnerId && k.ownerId === editingOwnerId;
        const otherOwner = k.ownerId && k.ownerId !== editingOwnerId ? ownersMap.get(k.ownerId) : null;
        const warnText = otherOwner
          ? ` <span class="badge badge-limited" style="font-size:0.7rem;">Milik: ${KosUtils.escapeHTML(otherOwner.nama)}</span>`
          : '';
        return `
          <label class="checkbox-item" style="align-items:flex-start;">
            <input type="checkbox" value="${KosUtils.escapeHTML(k.id)}" ${checked ? 'checked' : ''}>
            <span>
              <strong>${KosUtils.escapeHTML(k.nama)}</strong>
              <small style="color:var(--text-secondary);">(${KosUtils.escapeHTML(k.lokasi)})</small>
              ${warnText}
            </span>
          </label>
        `;
      })
      .join('');
  }

  function openCreateForm() {
    clearFormError();
    ownerForm.reset();
    editIdInp.value = '';
    formTitle.textContent = 'Buat Akun Pemilik Baru';
    emailInp.disabled = false;
    passField.style.display = 'block';
    passInp.required = true;
    passInp.value = OwnerModule.generatePassword(10);
    renderKosCheckboxes(null);
    formCard.style.display = 'block';
    namaInp.focus();
  }

  function openEditForm(owner) {
    clearFormError();
    ownerForm.reset();
    editIdInp.value = owner.id;
    formTitle.textContent = `Edit Akun: ${owner.nama}`;
    namaInp.value = owner.nama;
    emailInp.value = owner.email;
    emailInp.disabled = true;
    waInp.value = owner.whatsapp;
    passField.style.display = 'none';
    passInp.required = false;
    renderKosCheckboxes(owner.id);
    formCard.style.display = 'block';
    formCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function renderTable() {
    const owners = OwnerModule.listOwners();
    const allKos = AppStorage.getKosList();
    const q = (searchInput.value || '').trim().toLowerCase();

    const filtered = owners.filter(
      (o) =>
        !q ||
        o.nama.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        String(o.whatsapp || '').toLowerCase().includes(q)
    );

    countTitle.textContent = `Daftar Pemilik (${filtered.length})`;

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; color:var(--text-muted); padding:28px;">
            Belum ada akun pemilik yang terdaftar. Klik "Buat Akun Pemilik" untuk menambahkan.
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = filtered
      .map((o) => {
        const ownedKos = allKos.filter((k) => k.ownerId === o.id);
        const kosHtml =
          ownedKos.length > 0
            ? ownedKos
                .map(
                  (k) =>
                    `<span class="facility-chip">${KosUtils.escapeHTML(k.nama)} (${Number(k.kamarTersedia) || 0}/${Number(k.totalKamar) || 5})</span>`
                )
                .join(' ')
            : '<span style="color:var(--text-muted); font-size:0.84rem;">Belum dihubungkan</span>';
        const isActive = o.aktif !== false;
        const safeId = KosUtils.escapeHTML(o.id);

        return `
          <tr>
            <td>
              <strong>${KosUtils.escapeHTML(o.nama)}</strong>
              <div style="font-size:0.8rem; color:var(--text-secondary);">${KosUtils.escapeHTML(o.email)}</div>
            </td>
            <td>${KosUtils.escapeHTML(o.whatsapp || '-')}</td>
            <td>
              <div style="display:flex; flex-wrap:wrap; gap:6px;">
                <span class="badge badge-putra">${ownedKos.length} kos</span>
                ${kosHtml}
              </div>
            </td>
            <td>
              <span class="badge ${isActive ? 'badge-available' : 'badge-full'}">
                ${isActive ? 'Aktif' : 'Nonaktif'}
              </span>
            </td>
            <td>
              <div class="admin-actions-cell" style="flex-wrap:wrap;">
                <button type="button" class="btn btn-outline-primary btn-sm js-edit-owner" data-id="${safeId}">Edit</button>
                <button type="button" class="btn btn-outline btn-sm js-reset-owner" data-id="${safeId}">Reset Sandi</button>
                <button type="button" class="btn btn-outline btn-sm js-toggle-owner" data-id="${safeId}" data-active="${isActive ? '1' : '0'}">
                  ${isActive ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
                <button type="button" class="btn btn-danger-outline btn-sm js-delete-owner" data-id="${safeId}">Hapus</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    KosUtils.refreshIcons();
  }

  toggleFormBtn.addEventListener('click', openCreateForm);
  cancelFormBtn.addEventListener('click', () => {
    formCard.style.display = 'none';
    clearFormError();
  });

  genPassBtn.addEventListener('click', () => {
    passInp.value = OwnerModule.generatePassword(10);
  });

  closeCredentialBtn.addEventListener('click', () => {
    credentialCard.style.display = 'none';
    lastCredentialText = '';
    credentialContent.innerHTML = '';
  });

  copyCredentialBtn.addEventListener('click', async () => {
    if (!lastCredentialText) return;
    try {
      await navigator.clipboard.writeText(lastCredentialText);
      KosUtils.showToast('Kredensial disalin ke clipboard.');
    } catch (err) {
      KosUtils.showToast('Salin manual teks kredensial di atas.', true);
    }
  });

  ownerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormError();

    const editingId = editIdInp.value.trim();
    const selectedKosIds = Array.from(
      kosCheckboxesWrap.querySelectorAll('input[type="checkbox"]:checked')
    ).map((cb) => cb.value);

    // Peringatan bila mengambil alih kos dari pemilik lain
    const allKos = AppStorage.getKosList();
    const reassigned = allKos.filter(
      (k) => selectedKosIds.includes(k.id) && k.ownerId && k.ownerId !== editingId
    );
    if (reassigned.length > 0) {
      const names = reassigned.map((k) => k.nama).join(', ');
      const ok = await KosUtils.confirmModal({
        title: 'Pindahkan Kepemilikan Kos?',
        message: `Kos berikut sudah dimiliki akun lain dan akan dipindahkan: ${names}. Lanjutkan?`,
        confirmText: 'Ya, Pindahkan',
        cancelText: 'Batal',
        variant: 'warning',
        icon: 'alert-triangle'
      });
      if (!ok) return;
    }

    if (editingId) {
      const res = OwnerModule.updateOwner(
        editingId,
        {
          nama: namaInp.value,
          whatsapp: waInp.value,
          kosIds: selectedKosIds
        },
        currentAdmin
      );
      if (!res.ok) {
        showFormError(res.message);
        return;
      }
      KosUtils.showToast('Data pemilik berhasil diperbarui.');
      formCard.style.display = 'none';
      renderTable();
      return;
    }

    const res = OwnerModule.createOwner(
      {
        nama: namaInp.value,
        email: emailInp.value,
        whatsapp: waInp.value,
        password: passInp.value,
        kosIds: selectedKosIds
      },
      currentAdmin
    );

    if (!res.ok) {
      showFormError(res.message);
      return;
    }

    formCard.style.display = 'none';
    KosUtils.showToast('Akun pemilik berhasil dibuat.');
    showCredentialsOnce({
      title: 'Kredensial Akun Pemilik Baru',
      owner: res.owner,
      password: res.initialPassword
    });
    renderTable();
  });

  tableBody.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('.js-edit-owner');
    if (editBtn) {
      const owner = OwnerModule.getOwnerById(editBtn.getAttribute('data-id'));
      if (owner) openEditForm(owner);
      return;
    }

    const resetBtn = e.target.closest('.js-reset-owner');
    if (resetBtn) {
      const id = resetBtn.getAttribute('data-id');
      const owner = OwnerModule.getOwnerById(id);
      if (!owner) return;
      const ok = await KosUtils.confirmModal({
        title: `Reset Password "${owner.nama}"?`,
        message: 'Password lama tidak akan berlaku setelah direset.',
        confirmText: 'Ya, Reset Password',
        cancelText: 'Batal',
        variant: 'warning',
        icon: 'key-round'
      });
      if (!ok) return;
      const newPass = OwnerModule.generatePassword(10);
      const res = OwnerModule.resetPassword(id, newPass, currentAdmin);
      if (!res.ok) {
        KosUtils.showToast(res.message, true);
        return;
      }
      KosUtils.showToast('Password pemilik berhasil direset.');
      showCredentialsOnce({
        title: `Password Baru: ${owner.nama}`,
        owner: res.owner,
        password: res.newPassword
      });
      return;
    }

    const toggleBtn = e.target.closest('.js-toggle-owner');
    if (toggleBtn) {
      const id = toggleBtn.getAttribute('data-id');
      const currentlyActive = toggleBtn.getAttribute('data-active') === '1';
      const res = OwnerModule.setActive(id, !currentlyActive, currentAdmin);
      if (!res.ok) {
        KosUtils.showToast(res.message, true);
        return;
      }
      KosUtils.showToast(currentlyActive ? 'Akun pemilik dinonaktifkan.' : 'Akun pemilik diaktifkan.');
      renderTable();
      return;
    }

    const delBtn = e.target.closest('.js-delete-owner');
    if (delBtn) {
      const id = delBtn.getAttribute('data-id');
      const owner = OwnerModule.getOwnerById(id);
      if (!owner) return;
      const ok = await KosUtils.confirmModal({
        title: `Hapus Akun "${owner.nama}"?`,
        message: 'Relasi pemilik pada kos terkait akan dilepas.',
        confirmText: 'Ya, Hapus Akun',
        cancelText: 'Batal',
        variant: 'danger',
        icon: 'trash-2'
      });
      if (!ok) return;
      const res = OwnerModule.deleteOwner(id, currentAdmin);
      if (!res.ok) {
        KosUtils.showToast(res.message, true);
        return;
      }
      KosUtils.showToast('Akun pemilik berhasil dihapus.');
      renderTable();
    }
  });

  searchInput.addEventListener('input', renderTable);

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.USERS || key === AppStorage.KEYS.KOS) {
        renderTable();
      }
    });
  }

  renderTable();
  KosUtils.refreshIcons();
});
