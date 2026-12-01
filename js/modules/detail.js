/**
 * Modul helper data & ulasan untuk Halaman Detail Kos.
 */
const DetailModule = {
  getKosById(id) {
    if (!id) return null;
    const list = AppStorage.getKosList();
    return list.find((k) => k.id === id) || null;
  },

  getReviews(kosId) {
    const all = AppStorage.get(AppStorage.KEYS.REVIEWS, {});
    if (Array.isArray(all[kosId]) && all[kosId].length > 0) {
      return all[kosId];
    }
    const kos = this.getKosById(kosId);
    if (kos && Array.isArray(kos.reviews)) {
      return kos.reviews;
    }
    return [];
  },

  addReview(kosId, { nama, rating, komentar }) {
    const all = AppStorage.get(AppStorage.KEYS.REVIEWS, {});
    const current = this.getReviews(kosId);
    const newReview = {
      nama: nama.trim(),
      rating: Number(rating) || 5,
      createdAt: new Date().toISOString(),
      komentar: komentar.trim()
    };

    const updatedReviews = [newReview, ...current];
    all[kosId] = updatedReviews;
    AppStorage.set(AppStorage.KEYS.REVIEWS, all);

    // Hitung ulang rating & jumlah ulasan agar kartu & detail konsisten
    const sum = updatedReviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const avgRating = Number((sum / updatedReviews.length).toFixed(1));
    const count = updatedReviews.length;

    const kosList = AppStorage.getKosList().map((k) =>
      k.id === kosId ? { ...k, rating: avgRating, jumlahUlasan: count } : k
    );
    AppStorage.set(AppStorage.KEYS.KOS, kosList);

    return {
      reviews: updatedReviews,
      rating: avgRating,
      jumlahUlasan: count
    };
  }
};
