(() => {
  const themeStorageKey = 'masjid-theme';
  const validThemes = ['light', 'dark', 'system'];

  function readTheme() {
    try {
      const savedTheme = window.localStorage.getItem(themeStorageKey);
      return validThemes.includes(savedTheme) ? savedTheme : 'light';
    } catch (error) {
      console.warn('Browser storage is unavailable.', error);
      return 'light';
    }
  }

  function saveTheme(theme) {
    try {
      window.localStorage.setItem(themeStorageKey, theme);
    } catch (error) {
      console.warn('Browser storage is unavailable.', error);
    }
  }

  function applyTheme(theme) {
    const selectedTheme = validThemes.includes(theme) ? theme : 'light';
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolvedTheme = selectedTheme === 'system'
      ? (prefersDark ? 'dark' : 'light')
      : selectedTheme;

    document.documentElement.dataset.theme = resolvedTheme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.content = resolvedTheme === 'dark' ? '#202A2C' : '#FBF7EF';
    }

    const button = document.getElementById('themeToggle');
    const label = button?.querySelector('.theme-toggle-label');

    if (label) {
      label.textContent = resolvedTheme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode';
    }

    button?.setAttribute('aria-pressed', String(resolvedTheme === 'dark'));
    button?.setAttribute('aria-label', `Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`);
    saveTheme(selectedTheme);
    return selectedTheme;
  }

  function initializeThemeToggle() {
    const button = document.getElementById('themeToggle');
    let selectedTheme = applyTheme(readTheme());

    button?.addEventListener('click', () => {
      selectedTheme = applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
    const handleColorSchemeChange = () => {
      if (selectedTheme === 'system') applyTheme('system');
    };

    if (colorScheme.addEventListener) {
      colorScheme.addEventListener('change', handleColorSchemeChange);
    } else {
      colorScheme.addListener(handleColorSchemeChange);
    }
  }

  function initializeMobileNav() {
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('.main-nav');
    if (!toggle || !nav) return;

    const closeMenu = (restoreFocus = false) => {
      nav.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      if (restoreFocus) toggle.focus();
    };

    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') !== 'true';
      nav.classList.toggle('nav-open', isOpen);
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    });

    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        closeMenu(true);
      }
    });
  }

  window.mosqueSiteUI = Object.freeze({ initializeThemeToggle, initializeMobileNav });
})();
