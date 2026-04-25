export const THEME_STORAGE_KEY = 'hris_theme';
export const THEME_CHANGE_EVENT = 'hris-theme-change';
export const LIGHT_THEME = 'light';
export const DARK_THEME = 'dark';

function isValidTheme(theme) {
  return theme === LIGHT_THEME || theme === DARK_THEME;
}

export function getStoredTheme() {
  if (typeof window === 'undefined') {
    return null;
  }

  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  return isValidTheme(storedTheme) ? storedTheme : null;
}

export function getPreferredTheme() {
  const storedTheme = getStoredTheme();

  if (storedTheme) {
    return storedTheme;
  }

  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return DARK_THEME;
  }

  return LIGHT_THEME;
}

export function getCurrentTheme() {
  if (typeof document === 'undefined') {
    return getPreferredTheme();
  }

  const documentTheme = document.documentElement.dataset.theme;
  return isValidTheme(documentTheme) ? documentTheme : getPreferredTheme();
}

function updateThemeMeta(theme) {
  if (typeof document === 'undefined') {
    return;
  }

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  if (themeColorMeta) {
    themeColorMeta.setAttribute(
      'content',
      theme === DARK_THEME ? '#0b1220' : '#f4efe7',
    );
  }
}

export function applyTheme(theme, options = {}) {
  const nextTheme = theme === DARK_THEME ? DARK_THEME : LIGHT_THEME;
  const { persist = true } = options;

  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = nextTheme;
  }

  updateThemeMeta(nextTheme);

  if (persist && typeof window !== 'undefined') {
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(THEME_CHANGE_EVENT, {
        detail: {
          theme: nextTheme,
        },
      }),
    );
  }

  return nextTheme;
}

export function initializeTheme() {
  return applyTheme(getPreferredTheme(), { persist: false });
}
