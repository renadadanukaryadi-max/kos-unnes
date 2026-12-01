/**
 * Modul pengelolaan daftar kos favorit menggunakan AppStorage.
 */
const FavoriteModule = {
  getAll() {
    return AppStorage.get(AppStorage.KEYS.FAVORITES, []);
  },

  isFavorite(kosId) {
    return this.getAll().includes(kosId);
  },

  toggle(kosId) {
    const favorites = this.getAll();
    const exists = favorites.includes(kosId);
    const updated = exists
      ? favorites.filter((id) => id !== kosId)
      : [...favorites, kosId];

    AppStorage.set(AppStorage.KEYS.FAVORITES, updated);
    this.updateBadge();
    return !exists;
  },

  updateBadge() {
    const count = this.getAll().length;
    document.querySelectorAll('.nav-fav-count').forEach((badge) => {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'inline-flex' : 'none';
    });
  }
};
