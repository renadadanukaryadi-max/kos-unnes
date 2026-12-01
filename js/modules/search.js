/**
 * Modul pencarian kata kunci kos berdasarkan nama, wilayah, alamat, atau deskripsi.
 */
const SearchModule = {
  matchKeyword(kos, keyword) {
    const q = (keyword || '').trim().toLowerCase();
    if (!q) return true;

    const searchable = [
      kos.nama,
      kos.lokasi,
      kos.alamat,
      kos.tipe,
      kos.deskripsi,
      ...(kos.fasilitas || [])
    ]
      .join(' ')
      .toLowerCase();

    return searchable.includes(q);
  }
};
