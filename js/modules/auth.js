/**
 * Modul autentikasi KosUNNES (Login, Registrasi, 2 Akun Admin, & Lupa Sandi)
 * menggunakan AppStorage dengan hashing SHA-256.
 */
const AuthModule = {
  USERS_KEY: 'kosunnes_users',
  RESET_TOKENS_KEY: 'kosunnes_reset_tokens',

  ADMIN_ACCOUNTS: [
    {
      id: 'adm-utama',
      nama: 'Pengelola Utama KosUNNES',
      email: 'admin.utama@kosunnes.id',
      whatsapp: '081200001001',
      role: 'admin',
      passwordHash: '8a904f513cb7dbd2a3bc39ef5b7d9ef4df35020a6d482d4ea365b9caef009f79'
    },
    {
      id: 'adm-ops',
      nama: 'Admin Operasional Gunungpati',
      email: 'admin.operasional@kosunnes.id',
      whatsapp: '081200001002',
      role: 'admin',
      passwordHash: '1b63a5e789ed86ca35beb9dce7bb30c4c2e77c71b697e20339c04dfddfbde1f9'
    }
  ],

  /**
   * Implementasi sinkron SHA-256 (FIPS 180-4) agar bekerja di http/https maupun file://.
   */
  _sha256Hex(message) {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];

    const bytes = Array.from(new TextEncoder().encode(message));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) {
      bytes.push(0);
    }

    const highBits = Math.floor(bitLen / 0x100000000);
    const lowBits = bitLen >>> 0;
    bytes.push(
      (highBits >>> 24) & 0xff, (highBits >>> 16) & 0xff, (highBits >>> 8) & 0xff, highBits & 0xff,
      (lowBits >>> 24) & 0xff, (lowBits >>> 16) & 0xff, (lowBits >>> 8) & 0xff, lowBits & 0xff
    );

    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let i = 0; i < bytes.length; i += 64) {
      const w = new Array(64);
      for (let t = 0; t < 16; t += 1) {
        const j = i + t * 4;
        w[t] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
      }
      for (let t = 16; t < 64; t += 1) {
        const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }

      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t += 1) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g;
        g = f;
        f = e;
        e = (d + temp1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) >>> 0;
      }

      H[0] = (H[0] + a) >>> 0;
      H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0;
      H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0;
      H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0;
      H[7] = (H[7] + h) >>> 0;
    }

    return H.map((val) => val.toString(16).padStart(8, '0')).join('');
  },

  hashPassword(email, password) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    return this._sha256Hex(`kosunnes_v1:${normalizedEmail}:${password}`);
  },

  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  },

  getUsers() {
    return AppStorage.get(this.USERS_KEY, []);
  },

  /**
   * Menyimpan sesi login. Default ke sessionStorage agar 3 role bisa login bersamaan di tab berbeda.
   * Jika remember = true, simpan ke localStorage.
   */
  setSession(user, remember = false) {
    this.clearSession();
    try {
      const payload = JSON.stringify(user);
      if (remember) {
        localStorage.setItem(AppStorage.KEYS.USER, payload);
      } else {
        sessionStorage.setItem(AppStorage.KEYS.USER, payload);
      }
      return true;
    } catch (err) {
      console.warn('Gagal menyimpan sesi login:', err);
      return false;
    }
  },

  /**
   * Mengambil user sesi aktif: prioritas sessionStorage (per tab), lalu localStorage.
   */
  getCurrentUser() {
    try {
      const tabRaw = sessionStorage.getItem(AppStorage.KEYS.USER);
      if (tabRaw) return JSON.parse(tabRaw);
    } catch (err) {
      // abaikan error parse
    }
    return AppStorage.get(AppStorage.KEYS.USER, null);
  },

  /**
   * Menghapus sesi login dari sessionStorage maupun localStorage.
   */
  clearSession() {
    try {
      sessionStorage.removeItem(AppStorage.KEYS.USER);
    } catch (err) {
      // abaikan
    }
    try {
      localStorage.removeItem(AppStorage.KEYS.USER);
    } catch (err) {
      // abaikan
    }
  },

  isLoggedIn() {
    return Boolean(this.getCurrentUser());
  },

  isAdmin() {
    const user = this.getCurrentUser();
    return Boolean(user && user.role === 'admin');
  },

  isOwner() {
    const user = this.getCurrentUser();
    return Boolean(user && user.role === 'pemilik');
  },

  isStudent() {
    const user = this.getCurrentUser();
    return Boolean(user && user.role === 'student');
  },

  /**
   * Guard halaman berbasis role.
   */
  requireRole(roles = [], redirectUrl = '../login.html') {
    const user = this.getCurrentUser();
    const allowed = Array.isArray(roles) ? roles : [roles];
    if (!user || !allowed.includes(user.role)) {
      window.location.replace(redirectUrl);
      return false;
    }
    return true;
  },

  requireAdmin(redirectUrl = '../login.html?redirect=admin') {
    return this.requireRole(['admin'], redirectUrl);
  },

  /**
   * Mengecek apakah email sudah dipakai oleh akun admin atau user lain (mahasiswa/pemilik).
   */
  isEmailTaken(email, excludeUserId = null) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (this.ADMIN_ACCOUNTS.some((a) => a.email === normalizedEmail)) return true;
    const users = this.getUsers();
    return users.some(
      (u) => u.email === normalizedEmail && (!excludeUserId || u.id !== excludeUserId)
    );
  },

  register({ nama, email, whatsapp, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    if (!this.isValidEmail(normalizedEmail)) {
      return { ok: false, message: 'Format email tidak valid.' };
    }
    if (!password || password.length < 6) {
      return { ok: false, message: 'Password minimal terdiri dari 6 karakter.' };
    }

    const users = this.getUsers();
    if (this.isEmailTaken(normalizedEmail)) {
      return { ok: false, message: 'Email sudah terdaftar. Silakan masuk.' };
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      nama: nama.trim(),
      email: normalizedEmail,
      whatsapp: whatsapp.trim(),
      passwordHash: this.hashPassword(normalizedEmail, password),
      role: 'student',
      createdAt: new Date().toISOString()
    };

    AppStorage.set(this.USERS_KEY, [...users, newUser]);
    const sessionUser = {
      id: newUser.id,
      nama: newUser.nama,
      email: newUser.email,
      whatsapp: newUser.whatsapp,
      role: 'student'
    };
    this.setSession(sessionUser, false);
    return { ok: true, user: sessionUser };
  },

  login(email, password, remember = false) {
    const normalizedEmail = email.trim().toLowerCase();
    const inputHash = this.hashPassword(normalizedEmail, password);

    // Cek 2 akun Admin terdaftar
    const adminFound = this.ADMIN_ACCOUNTS.find(
      (a) => a.email === normalizedEmail && a.passwordHash === inputHash
    );
    if (adminFound) {
      const sessionAdmin = {
        id: adminFound.id,
        nama: adminFound.nama,
        email: adminFound.email,
        whatsapp: adminFound.whatsapp,
        role: 'admin'
      };
      this.setSession(sessionAdmin, remember);
      return { ok: true, user: sessionAdmin };
    }

    // Cek akun Mahasiswa & Pemilik Kos
    const users = this.getUsers();
    const found = users.find((u) => {
      if (u.email !== normalizedEmail) return false;
      if (u.passwordHash) return u.passwordHash === inputHash;
      return u.password === password;
    });

    if (!found) {
      return { ok: false, message: 'Email atau password tidak sesuai.' };
    }

    if (found.role === 'pemilik' && found.aktif === false) {
      return {
        ok: false,
        message: 'Akun pemilik ini sedang dinonaktifkan. Silakan hubungi Admin KosUNNES.'
      };
    }

    const sessionUser = {
      id: found.id,
      nama: found.nama,
      email: found.email,
      whatsapp: found.whatsapp,
      role: found.role || 'student'
    };
    this.setSession(sessionUser, remember);
    return { ok: true, user: sessionUser };
  },

  _generateOtpCode() {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return String(100000 + (arr[0] % 900000));
    }
    return String(Math.floor(100000 + Math.random() * 900000));
  },

  requestPasswordReset(email) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!this.isValidEmail(normalizedEmail)) {
      return { ok: false, message: 'Masukkan alamat email yang valid.' };
    }

    if (this.ADMIN_ACCOUNTS.some((a) => a.email === normalizedEmail)) {
      return {
        ok: false,
        message: 'Akun admin tidak dapat direset melalui formulir ini. Hubungi pengelola utama.'
      };
    }

    const users = this.getUsers();
    const user = users.find((u) => u.email === normalizedEmail);
    if (!user) {
      return {
        ok: false,
        message: 'Email tidak ditemukan. Pastikan Anda sudah mendaftar terlebih dahulu.'
      };
    }

    if (user.role === 'pemilik') {
      return {
        ok: false,
        message: 'Akun pemilik kos tidak dapat direset mandiri. Hubungi admin untuk reset kata sandi.'
      };
    }

    const code = this._generateOtpCode();
    const expiresMinutes = 10;
    const tokens = AppStorage.get(this.RESET_TOKENS_KEY, {});
    tokens[normalizedEmail] = {
      code,
      expiresAt: Date.now() + expiresMinutes * 60 * 1000,
      attempts: 0
    };
    AppStorage.set(this.RESET_TOKENS_KEY, tokens);

    return {
      ok: true,
      email: normalizedEmail,
      nama: user.nama,
      code,
      expiresMinutes
    };
  },

  resetPasswordWithCode({ email, code, newPassword }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(code || '').trim();
    const tokens = AppStorage.get(this.RESET_TOKENS_KEY, {});
    const token = tokens[normalizedEmail];

    if (!token) {
      return {
        ok: false,
        message: 'Belum ada kode verifikasi aktif untuk email ini. Minta kode terlebih dahulu.'
      };
    }

    if (Date.now() > token.expiresAt) {
      delete tokens[normalizedEmail];
      AppStorage.set(this.RESET_TOKENS_KEY, tokens);
      return {
        ok: false,
        message: 'Kode verifikasi sudah kedaluwarsa. Silakan kirim ulang kode baru.'
      };
    }

    if (token.attempts >= 5) {
      delete tokens[normalizedEmail];
      AppStorage.set(this.RESET_TOKENS_KEY, tokens);
      return {
        ok: false,
        message: 'Terlalu banyak percobaan salah. Silakan minta kode verifikasi baru.'
      };
    }

    if (cleanCode !== token.code) {
      token.attempts += 1;
      tokens[normalizedEmail] = token;
      AppStorage.set(this.RESET_TOKENS_KEY, tokens);
      const remaining = Math.max(0, 5 - token.attempts);
      return {
        ok: false,
        message: `Kode verifikasi tidak sesuai. Sisa percobaan: ${remaining}.`
      };
    }

    if (!newPassword || newPassword.length < 6) {
      return { ok: false, message: 'Kata sandi baru minimal terdiri dari 6 karakter.' };
    }

    const users = this.getUsers().map((u) => {
      if (u.email !== normalizedEmail) return u;
      const updated = { ...u, passwordHash: this.hashPassword(normalizedEmail, newPassword) };
      delete updated.password;
      return updated;
    });

    AppStorage.set(this.USERS_KEY, users);
    delete tokens[normalizedEmail];
    AppStorage.set(this.RESET_TOKENS_KEY, tokens);

    return {
      ok: true,
      message: 'Kata sandi berhasil diperbarui. Silakan masuk menggunakan sandi baru.'
    };
  },

  logout() {
    this.clearSession();
  }
};
