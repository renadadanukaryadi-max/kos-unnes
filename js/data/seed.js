/**
 * Seed data demo satu kali (non-destruktif) untuk KosUNNES.
 * - 2 akun pemilik kos contoh (pemilik.harmoni@kosunnes.id & pemilik.greenhouse@kosunnes.id)
 *   Password demo keduanya: Pemilik123!
 * - 2 iklan aktif contoh (slot #1 & #2) agar 1 slot kosong promo terlihat di Beranda.
 */
(function runDemoSeedOnce() {
  if (typeof AppStorage === 'undefined' || typeof AuthModule === 'undefined') return;
  if (AppStorage.get(AppStorage.KEYS.SEED_FLAG, false)) return;

  const formatOffsetDate = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  // Pastikan kos sudah dimigrasi terlebih dahulu
  const kosList = AppStorage.getKosList();
  const users = AuthModule.getUsers();
  let usersChanged = false;
  let nextUsers = [...users];

  const demoOwners = [
    {
      id: 'own-demo-harmoni',
      role: 'pemilik',
      nama: 'Ibu Siti Rahmawati',
      email: 'pemilik.harmoni@kosunnes.id',
      whatsapp: '081234567801',
      passwordPlain: 'Pemilik123!',
      kosId: 'kos-harmoni'
    },
    {
      id: 'own-demo-greenhouse',
      role: 'pemilik',
      nama: 'Bapak Hendro Susilo',
      email: 'pemilik.greenhouse@kosunnes.id',
      whatsapp: '081322334402',
      passwordPlain: 'Pemilik123!',
      kosId: 'kos-green-house'
    }
  ];

  const ownerByKosId = {};
  demoOwners.forEach((d) => {
    const existing = nextUsers.find((u) => u.email === d.email);
    if (existing) {
      ownerByKosId[d.kosId] = existing.id;
      return;
    }
    nextUsers.push({
      id: d.id,
      role: 'pemilik',
      nama: d.nama,
      email: d.email,
      whatsapp: d.whatsapp,
      passwordHash: AuthModule.hashPassword(d.email, d.passwordPlain),
      aktif: true,
      mustChangePassword: false,
      createdAt: new Date().toISOString(),
      createdBy: 'adm-utama'
    });
    ownerByKosId[d.kosId] = d.id;
    usersChanged = true;
  });

  if (usersChanged) {
    AppStorage.set(AppStorage.KEYS.USERS, nextUsers);
  }

  // Hubungkan ownerId hanya jika kos tersebut belum memiliki pemilik
  let kosChanged = false;
  const nextKosList = kosList.map((k) => {
    if (!k.ownerId && ownerByKosId[k.id]) {
      kosChanged = true;
      return { ...k, ownerId: ownerByKosId[k.id] };
    }
    return k;
  });
  if (kosChanged) {
    AppStorage.set(AppStorage.KEYS.KOS, nextKosList);
  }

  // Seed 2 iklan aktif hanya jika daftar iklan masih kosong
  const existingAds = AppStorage.get(AppStorage.KEYS.ADS, []);
  if (!Array.isArray(existingAds) || existingAds.length === 0) {
    const start = formatOffsetDate(0);
    const end = formatOffsetDate(29);
    const validIds = new Set(nextKosList.map((k) => k.id));
    const demoAds = [];

    if (validIds.has('kos-harmoni')) {
      demoAds.push({
        id: 'ad-demo-1',
        kosId: 'kos-harmoni',
        slot: 1,
        tanggalMulai: start,
        tanggalSelesai: end,
        biaya: 150000,
        metodeBayar: 'Transfer',
        refBayar: 'DEMO-TF-001',
        catatan: 'Contoh iklan aktif slot #1 (data demo).',
        dihentikan: false,
        dibuatOleh: 'adm-utama',
        createdAt: new Date().toISOString()
      });
    }
    if (validIds.has('kos-asri-residence')) {
      demoAds.push({
        id: 'ad-demo-2',
        kosId: 'kos-asri-residence',
        slot: 2,
        tanggalMulai: start,
        tanggalSelesai: end,
        biaya: 150000,
        metodeBayar: 'WhatsApp',
        refBayar: 'DEMO-WA-002',
        catatan: 'Contoh iklan aktif slot #2 (data demo).',
        dihentikan: false,
        dibuatOleh: 'adm-utama',
        createdAt: new Date().toISOString()
      });
    }

    if (demoAds.length > 0) {
      AppStorage.set(AppStorage.KEYS.ADS, demoAds);
    }
  }

  AppStorage.set(AppStorage.KEYS.SEED_FLAG, true);
})();
