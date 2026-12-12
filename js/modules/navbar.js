/**
 * Modul Navbar & Footer bersama untuk halaman utama KosUNNES.
 */
const NavbarModule = {
  render(activePage = 'home') {
    const navContainer = document.getElementById('app-navbar');
    if (navContainer) {
      const user = typeof AuthModule !== 'undefined' ? AuthModule.getCurrentUser() : null;
      const safeName = user ? KosUtils.escapeHTML(user.nama) : '';
      const adminLink =
        user && user.role === 'admin'
          ? `<a href="admin/dashboard.html" class="btn btn-accent btn-sm" title="Dashboard Admin"><i data-lucide="shield" width="15" height="15" aria-hidden="true"></i> Admin</a>`
          : '';
      const ownerLink =
        user && user.role === 'pemilik'
          ? `<a href="pemilik/dashboard.html" class="btn btn-accent btn-sm" title="Panel Pemilik"><i data-lucide="key-round" width="15" height="15" aria-hidden="true"></i> Panel Pemilik</a>`
          : '';

      const profileHref =
        user && user.role === 'admin'
          ? 'admin/dashboard.html'
          : user && user.role === 'pemilik'
          ? 'pemilik/dashboard.html'
          : 'riwayat.html';

      const authHtml = user
        ? `${adminLink}${ownerLink}
           <a href="${profileHref}" class="btn btn-outline btn-sm" title="Akun aktif"><i data-lucide="user" width="15" height="15" aria-hidden="true"></i> ${safeName}</a>
           <button type="button" class="btn btn-outline btn-sm js-logout-btn" title="Keluar"><i data-lucide="log-out" width="15" height="15" aria-hidden="true"></i> Keluar</button>`
        : `<a href="login.html" class="btn btn-outline btn-sm">Masuk</a>
           <a href="register.html" class="btn btn-primary btn-sm">Daftar</a>`;

      navContainer.innerHTML = `
        <header class="navbar">
          <div class="container navbar-inner">
            <a href="index.html" class="navbar-brand">
              <img src="assets/images/logo/logo.svg" alt="Logo KosUNNES">
              <span>Kos<em>UNNES</em></span>
            </a>

            <nav class="navbar-menu" id="navbarMenu" aria-label="Navigasi Utama">
              <a href="index.html" class="nav-link ${activePage === 'home' ? 'active' : ''}">
                <i data-lucide="home" width="16" height="16" aria-hidden="true"></i> Beranda
              </a>
              <a href="cari-kos.html" class="nav-link ${activePage === 'cari' ? 'active' : ''}">
                <i data-lucide="search" width="16" height="16" aria-hidden="true"></i> Cari Kos
              </a>
              <a href="favorit.html" class="nav-link ${activePage === 'favorit' ? 'active' : ''}">
                <i data-lucide="heart" width="16" height="16" aria-hidden="true"></i> Favorit
                <span class="nav-badge nav-fav-count" style="display:none">0</span>
              </a>
              <a href="riwayat.html" class="nav-link ${activePage === 'riwayat' ? 'active' : ''}">
                <i data-lucide="clipboard-list" width="16" height="16" aria-hidden="true"></i> Riwayat
              </a>
              ${
                user && user.role === 'student'
                  ? `<a href="chat.html" class="nav-link ${activePage === 'chat' ? 'active' : ''}">
                       <i data-lucide="message-square" width="16" height="16" aria-hidden="true"></i> Chat
                       <span class="nav-badge nav-chat-count" style="display:none">0</span>
                     </a>`
                  : ''
              }
              <div class="navbar-actions-mobile">
                ${authHtml}
              </div>
            </nav>

            <div class="navbar-actions">
              ${authHtml}
            </div>

            <button
              type="button"
              class="navbar-toggle"
              id="navbarToggle"
              aria-label="Buka Menu Navigasi"
              aria-expanded="false"
              aria-controls="navbarMenu"
            >
              <i data-lucide="menu" width="22" height="22" aria-hidden="true"></i>
            </button>
          </div>
        </header>
      `;

      const toggleBtn = document.getElementById('navbarToggle');
      const menuEl = document.getElementById('navbarMenu');
      const headerEl = navContainer.querySelector('.navbar');

      const setMenuOpen = (open) => {
        if (!menuEl || !toggleBtn) return;
        menuEl.classList.toggle('open', open);
        toggleBtn.setAttribute('aria-expanded', String(open));
        toggleBtn.setAttribute('aria-label', open ? 'Tutup Menu Navigasi' : 'Buka Menu Navigasi');
        document.body.classList.toggle('mobile-nav-open', open);
        toggleBtn.innerHTML = '<i data-lucide="' + (open ? 'x' : 'menu') + '" width="22" height="22" aria-hidden="true"></i>';
        if (typeof KosUtils !== 'undefined' && typeof KosUtils.refreshIcons === 'function') {
          KosUtils.refreshIcons();
        }
      };
      const closeMenu = () => setMenuOpen(false);

      if (toggleBtn && menuEl) {
        toggleBtn.addEventListener('click', () => {
          setMenuOpen(!menuEl.classList.contains('open'));
        });

        menuEl.querySelectorAll('.nav-link').forEach((link) => {
          link.addEventListener('click', closeMenu);
        });

        document.addEventListener('click', (e) => {
          if (menuEl.classList.contains('open') && headerEl && !headerEl.contains(e.target)) {
            closeMenu();
          }
        });

        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && menuEl.classList.contains('open')) {
            closeMenu();
            toggleBtn.focus();
          }
        });

        window.addEventListener('resize', () => {
          if (window.innerWidth > 768 && menuEl.classList.contains('open')) closeMenu();
        }, { passive: true });
      }

      navContainer.querySelectorAll('.js-logout-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof AuthModule !== 'undefined') {
            AuthModule.clearSession();
          }
          window.location.reload();
        });
      });
    }

    const footerContainer = document.getElementById('app-footer');
    if (footerContainer) {
      footerContainer.innerHTML = `
        <footer class="footer">
          <div class="container">
            <div class="footer-grid">
              <div>
                <div class="footer-brand">
                  <img src="assets/images/logo/logo.svg" alt="Logo KosUNNES">
                  <span>KosUNNES</span>
                </div>
                <p class="footer-desc">
                  Temukan Kos Nyaman, Dekat Kampus, dan Sesuai Budget. Platform pencarian dan pemesanan kos mahasiswa Universitas Negeri Semarang (prototype client-side).
                </p>
              </div>

              <div>
                <h3 class="footer-title">Navigasi</h3>
                <ul class="footer-links">
                  <li><a href="index.html">Beranda</a></li>
                  <li><a href="cari-kos.html">Cari Kos</a></li>
                  <li><a href="favorit.html">Kos Favorit</a></li>
                  <li><a href="riwayat.html">Riwayat Pemesanan</a></li>
                  <li><a href="chat.html">Chat dengan Admin</a></li>
                  <li><a href="login.html">Masuk / Daftar</a></li>
                </ul>
              </div>

              <div>
                <h3 class="footer-title">Wilayah Populer</h3>
                <ul class="footer-links">
                  <li><a href="cari-kos.html?lokasi=Sekaran">Kos Sekaran</a></li>
                  <li><a href="cari-kos.html?lokasi=Banaran">Kos Banaran</a></li>
                  <li><a href="cari-kos.html?lokasi=Patemon">Kos Patemon</a></li>
                  <li><a href="cari-kos.html?lokasi=Kalisegoro">Kos Kalisegoro</a></li>
                  <li><a href="cari-kos.html?lokasi=Trangkil">Kos Trangkil</a></li>
                  <li><a href="cari-kos.html?lokasi=Sumurejo">Kos Sumurejo</a></li>
                </ul>
              </div>

              <div>
                <h3 class="footer-title">Catatan Prototype</h3>
                <div class="footer-disclaimer">
                  Website ini adalah prototype client-side (tanpa backend). Data disimpan di localStorage browser masing-masing dan pembayaran dilakukan manual di luar web.
                </div>
              </div>
            </div>

            <div class="footer-bottom">
              <span>&copy; 2026 KosUNNES — Prototype Interaktif Pencarian Kos Mahasiswa UNNES.</span>
              <span>Kawasan Gunungpati, Kota Semarang</span>
            </div>
          </div>
        </footer>
      `;
    }

    FavoriteModule.updateBadge();
    if (typeof ChatModule !== 'undefined' && typeof ChatModule.updateBadges === 'function') {
      ChatModule.updateBadges();
    }
    if (typeof AppSync !== 'undefined' && !this._chatSyncBound) {
      this._chatSyncBound = true;
      AppSync.onDataChange((key) => {
        if (key === AppStorage.KEYS.CHAT_THREADS || key === AppStorage.KEYS.CHAT_MESSAGES) {
          if (typeof ChatModule !== 'undefined' && typeof ChatModule.updateBadges === 'function') {
            ChatModule.updateBadges();
          }
        }
      });
    }
  },

  renderAdminSidebar(activeMenu = 'dashboard') {
    const sidebarContainer = document.getElementById('admin-sidebar');
    if (!sidebarContainer) return;

    const unreadAdmin =
      typeof ChatModule !== 'undefined' && typeof ChatModule.getUnreadCountForAdmin === 'function'
        ? ChatModule.getUnreadCountForAdmin()
        : 0;
    const chatBadgeHtml =
      unreadAdmin > 0
        ? `<span class="nav-badge nav-admin-chat-count" style="margin-left:auto;">${unreadAdmin}</span>`
        : `<span class="nav-badge nav-admin-chat-count" style="margin-left:auto; display:none;">0</span>`;

    sidebarContainer.innerHTML = `
      <aside class="admin-sidebar" id="adminSidebarAside">
        <div class="admin-brand-row">
          <a href="dashboard.html" class="admin-brand">
            <img src="../assets/images/logo/logo.svg" alt="Logo KosUNNES">
            <div>
              <span>KosUNNES</span>
              <small>Panel Admin</small>
            </div>
          </a>
          <button
            type="button"
            class="admin-sidebar-toggle"
            id="adminSidebarToggle"
            aria-label="Buka Menu Admin"
            aria-expanded="false"
            aria-controls="adminSidebarNav"
          >
            <i data-lucide="menu" width="20" height="20" aria-hidden="true"></i>
          </button>
        </div>

        <nav class="admin-nav" id="adminSidebarNav" aria-label="Navigasi Admin">
          <a href="dashboard.html" class="admin-nav-link ${activeMenu === 'dashboard' ? 'active' : ''}">
            <i data-lucide="layout-dashboard" width="18" height="18" aria-hidden="true"></i> Dashboard
          </a>
          <a href="kelola-kos.html" class="admin-nav-link ${activeMenu === 'kelola-kos' ? 'active' : ''}">
            <i data-lucide="building-2" width="18" height="18" aria-hidden="true"></i> Kelola Kos
          </a>
          <a href="tambah-kos.html" class="admin-nav-link ${activeMenu === 'tambah-kos' ? 'active' : ''}">
            <i data-lucide="plus-circle" width="18" height="18" aria-hidden="true"></i> Tambah Kos
          </a>
          <a href="kelola-pemilik.html" class="admin-nav-link ${activeMenu === 'kelola-pemilik' ? 'active' : ''}">
            <i data-lucide="users" width="18" height="18" aria-hidden="true"></i> Kelola Pemilik
          </a>
          <a href="kelola-iklan.html" class="admin-nav-link ${activeMenu === 'kelola-iklan' ? 'active' : ''}">
            <i data-lucide="megaphone" width="18" height="18" aria-hidden="true"></i> Iklan Top 3
          </a>
          <a href="kelola-pemesanan.html" class="admin-nav-link ${activeMenu === 'kelola-pemesanan' ? 'active' : ''}">
            <i data-lucide="clipboard-check" width="18" height="18" aria-hidden="true"></i> Kelola Pemesanan
          </a>
          <a href="chat.html" class="admin-nav-link ${activeMenu === 'chat' ? 'active' : ''}">
            <i data-lucide="message-square" width="18" height="18" aria-hidden="true"></i> Chat
            ${chatBadgeHtml}
          </a>
        </nav>

        <div class="admin-sidebar-footer">
          <a href="../index.html" class="admin-nav-link">
            <i data-lucide="arrow-left" width="18" height="18" aria-hidden="true"></i> Kembali ke Website
          </a>
          <button type="button" class="admin-nav-link js-admin-logout" style="width:100%; text-align:left;">
            <i data-lucide="log-out" width="18" height="18" aria-hidden="true"></i> Keluar Admin
          </button>
        </div>
      </aside>
    `;

    const sidebarAside = document.getElementById('adminSidebarAside');
    const sidebarToggle = document.getElementById('adminSidebarToggle');
    if (sidebarAside && sidebarToggle) {
      sidebarToggle.addEventListener('click', () => {
        const isOpen = sidebarAside.classList.toggle('mobile-open');
        sidebarToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }

    const logoutBtn = sidebarContainer.querySelector('.js-admin-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        if (typeof AuthModule !== 'undefined') {
          AuthModule.clearSession();
        }
        window.location.href = '../login.html';
      });
    }
  },

  renderOwnerSidebar(activeMenu = 'dashboard') {
    const sidebarContainer = document.getElementById('owner-sidebar');
    if (!sidebarContainer) return;

    sidebarContainer.innerHTML = `
      <aside class="admin-sidebar" id="ownerSidebarAside">
        <div class="admin-brand-row">
          <a href="dashboard.html" class="admin-brand">
            <img src="../assets/images/logo/logo.svg" alt="Logo KosUNNES">
            <div>
              <span>KosUNNES</span>
              <small>Panel Pemilik</small>
            </div>
          </a>
          <button
            type="button"
            class="admin-sidebar-toggle"
            id="ownerSidebarToggle"
            aria-label="Buka Menu Pemilik"
            aria-expanded="false"
            aria-controls="ownerSidebarNav"
          >
            <i data-lucide="menu" width="20" height="20" aria-hidden="true"></i>
          </button>
        </div>

        <nav class="admin-nav" id="ownerSidebarNav" aria-label="Navigasi Pemilik Kos">
          <a href="dashboard.html" class="admin-nav-link ${activeMenu === 'dashboard' ? 'active' : ''}">
            <i data-lucide="layout-dashboard" width="18" height="18" aria-hidden="true"></i> Dashboard
          </a>
          <a href="kelola-kamar.html" class="admin-nav-link ${activeMenu === 'kelola-kamar' ? 'active' : ''}">
            <i data-lucide="bed-double" width="18" height="18" aria-hidden="true"></i> Kelola Kamar
          </a>
        </nav>

        <div class="admin-sidebar-footer">
          <a href="../index.html" class="admin-nav-link">
            <i data-lucide="arrow-left" width="18" height="18" aria-hidden="true"></i> Kembali ke Website
          </a>
          <button type="button" class="admin-nav-link js-owner-logout" style="width:100%; text-align:left;">
            <i data-lucide="log-out" width="18" height="18" aria-hidden="true"></i> Keluar
          </button>
        </div>
      </aside>
    `;

    const ownerAside = document.getElementById('ownerSidebarAside');
    const ownerToggle = document.getElementById('ownerSidebarToggle');
    if (ownerAside && ownerToggle) {
      ownerToggle.addEventListener('click', () => {
        const isOpen = ownerAside.classList.toggle('mobile-open');
        ownerToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }

    const logoutBtn = sidebarContainer.querySelector('.js-owner-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        if (typeof AuthModule !== 'undefined') {
          AuthModule.clearSession();
        }
        window.location.href = '../login.html';
      });
    }
  }
};
