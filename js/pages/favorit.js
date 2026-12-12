/**
 * Logika halaman Kos Favorit & Perbandingan Kos (favorit.html).
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('favorit');

  const grid = document.getElementById('favoritGrid');
  const compareSection = document.getElementById('compareSection');
  const compareTable = document.getElementById('compareTable');

  function renderCompareTable(favKosList) {
    if (favKosList.length < 2) {
      compareSection.style.display = 'none';
      return;
    }

    compareSection.style.display = 'block';
    const items = favKosList.slice(0, 4);

    const rows = [
      {
        label: 'Nama Kos',
        render: (k) =>
          `<strong><a href="detail-kos.html?id=${encodeURIComponent(k.id)}" class="text-primary">${KosUtils.escapeHTML(k.nama)}</a></strong>`
      },
      {
        label: 'Harga / Bulan',
        render: (k) => `<strong>${KosUtils.formatRupiah(k.harga)}</strong>`
      },
      {
        label: 'Wilayah',
        render: (k) => `${KosUtils.escapeHTML(k.lokasi)}, Gunungpati`
      },
      {
        label: 'Jarak ke UNNES',
        render: (k) => KosUtils.escapeHTML(k.jarakText)
      },
      {
        label: 'Tipe Kos',
        render: (k) =>
          `<span class="badge ${KosUtils.getTipeBadgeClass(k.tipe)}">${KosUtils.escapeHTML(k.tipe)}</span>`
      },
      {
        label: 'Ketersediaan',
        render: (k) =>
          k.kamarTersedia > 0
            ? `${KosUtils.escapeHTML(k.statusKamar)} (${k.kamarTersedia} kamar)`
            : 'Penuh'
      },
      {
        label: 'Fasilitas Utama',
        render: (k) => (k.fasilitas || []).map((f) => KosUtils.escapeHTML(f)).join(', ')
      },
      {
        label: 'Rating',
        render: (k) => `★ ${Number(k.rating).toFixed(1)} (${Number(k.jumlahUlasan) || 0} ulasan)`
      }
    ];

    compareTable.innerHTML = `
      <tbody>
        ${rows
          .map(
            (row) => `
              <tr>
                <th>${row.label}</th>
                ${items.map((k) => `<td>${row.render(k)}</td>`).join('')}
              </tr>
            `
          )
          .join('')}
      </tbody>
    `;
  }

  function renderFavorites() {
    const favIds = FavoriteModule.getAll();
    const allKos = AppStorage.getKosList();
    const favKosList = allKos.filter((k) => favIds.includes(k.id));

    if (favKosList.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">
            <i data-lucide="heart" width="26" height="26" aria-hidden="true"></i>
          </div>
          <h3>Belum ada kos favorit</h3>
          <p>Tekan ikon hati pada kartu kos untuk menyimpan dan membandingkan pilihan kos Anda.</p>
          <a href="cari-kos.html" class="btn btn-primary btn-sm">Jelajahi Kos</a>
        </div>
      `;
      compareSection.style.display = 'none';
    } else {
      grid.innerHTML = favKosList.map((k) => KosUtils.renderKosCard(k, { enableDiscoveryActions: true })).join('');
      renderCompareTable(favKosList);
    }

    KosUtils.refreshIcons();
    KosUtils.updateGlobalCompareUI();
  }

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fav-id]');
    if (btn) {
      e.stopPropagation();
      const kosId = btn.getAttribute('data-fav-id');
      FavoriteModule.toggle(kosId);
      KosUtils.showToast('Kos dihapus dari daftar Favorit.');
      renderFavorites();
      return;
    }

    if (e.target.closest('a, button')) return;
    const card = e.target.closest('.kos-card[data-kos-href]');
    if (card) {
      window.location.href = card.getAttribute('data-kos-href');
    }
  });

  renderFavorites();

  if (typeof AppSync !== 'undefined') {
    AppSync.onDataChange((key) => {
      if (key === AppStorage.KEYS.KOS || key === AppStorage.KEYS.FAVORITES) {
        renderFavorites();
      }
    });
  }
});
