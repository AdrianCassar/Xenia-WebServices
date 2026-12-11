// Shared by every page: shows the announcement banner until it is dismissed.
(() => {
  const BANNER_KEY = 'dismissed-banner';

  const storage = {
    get(key: string): string | null {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key: string, value: string): void {
      try {
        localStorage.setItem(key, value);
      } catch {
        // Private mode or storage disabled, the choice lasts for this page only.
      }
    },
  };

  document.addEventListener('DOMContentLoaded', () => {
    // A banner stays hidden once dismissed, until its id changes.
    const banner = document.querySelector<HTMLElement>('.banner[data-id]');

    if (banner) {
      const id = banner.dataset.id ?? '';

      if (storage.get(BANNER_KEY) == id) {
        banner.remove();
      } else {
        banner.hidden = false;
        banner.querySelector('.banner-close')?.addEventListener('click', () => {
          storage.set(BANNER_KEY, id);
          banner.remove();
        });
      }
    }
  });
})();
