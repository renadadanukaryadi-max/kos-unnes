/**
 * Modul filter dan pengurutan daftar kos untuk Halaman Cari Kos.
 */
const FilterModule = {
  apply(kosList, criteria) {
    const {
      keyword = '',
      lokasi = '',
      tipe = '',
      minHarga = 0,
      maxHarga = 0,
      fasilitas = [],
      maxJarak = 0,
      hanyaTersedia = false,
      sortBy = 'default'
    } = criteria;

    const filtered = kosList.filter((kos) => {
      if (!SearchModule.matchKeyword(kos, keyword)) return false;
      if (lokasi && kos.lokasi !== lokasi) return false;
      if (tipe && kos.tipe !== tipe) return false;
      if (minHarga > 0 && kos.harga < minHarga) return false;
      if (maxHarga > 0 && kos.harga > maxHarga) return false;
      if (maxJarak > 0 && kos.jarakKm > maxJarak) return false;
      if (hanyaTersedia && kos.kamarTersedia <= 0) return false;

      if (fasilitas.length > 0) {
        const kosFas = (kos.fasilitas || []).map((f) => f.toLowerCase());
        const hasAll = fasilitas.every((req) => kosFas.includes(req.toLowerCase()));
        if (!hasAll) return false;
      }

      return true;
    });

    const result = [...filtered];
    if (sortBy === 'harga-asc') {
      result.sort((a, b) => a.harga - b.harga);
    } else if (sortBy === 'harga-desc') {
      result.sort((a, b) => b.harga - a.harga);
    } else if (sortBy === 'jarak-asc') {
      result.sort((a, b) => a.jarakKm - b.jarakKm);
    } else if (sortBy === 'rating-desc') {
      result.sort((a, b) => b.rating - a.rating);
    }

    return result;
  }
};
