// Shared by every page, loaded before the page scripts.

// eslint-disable-next-line unused-imports/no-unused-vars -- used by the page scripts
function titleSerial(titleId?: string): string | null {
  if (!titleId || !/^[0-9a-f]{8}$/i.test(titleId)) {
    return null;
  }

  const prefix = [titleId.slice(0, 2), titleId.slice(2, 4)].map((byte) =>
    parseInt(byte, 16),
  );

  if (!/^[0-9A-Z]{2}$/.test(String.fromCharCode(...prefix))) {
    return null;
  }

  const number = parseInt(titleId.slice(4), 16);

  return `${String.fromCharCode(...prefix)}-${String(number).padStart(3, '0')}`;
}

// Shows the announcement banner until it is dismissed.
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
