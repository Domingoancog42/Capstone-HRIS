import { useEffect, useState } from 'react';
import {
  applyTheme,
  DARK_THEME,
  getCurrentTheme,
  LIGHT_THEME,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
} from '../../utils/theme';

const SUN_RAYS = Array.from({ length: 8 }, (_, index) => index + 1);

export default function DarkModeToggle({ className = '' }) {
  const [theme, setTheme] = useState(() => getCurrentTheme());
  const isDarkMode = theme === DARK_THEME;

  useEffect(() => {
    const syncTheme = (event) => {
      setTheme(event.detail?.theme ?? getCurrentTheme());
    };

    const syncThemeFromStorage = (event) => {
      if (event.key === THEME_STORAGE_KEY) {
        const nextTheme = applyTheme(
          event.newValue === DARK_THEME ? DARK_THEME : LIGHT_THEME,
          { persist: false },
        );
        setTheme(nextTheme);
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, syncTheme);
    window.addEventListener('storage', syncThemeFromStorage);

    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, syncTheme);
      window.removeEventListener('storage', syncThemeFromStorage);
    };
  }, []);

  const handleToggle = () => {
    const nextTheme = applyTheme(isDarkMode ? LIGHT_THEME : DARK_THEME);
    setTheme(nextTheme);
  };

  return (
    <button
      aria-label={isDarkMode ? 'Switch to day mode' : 'Switch to night mode'}
      aria-pressed={isDarkMode}
      className={['theme-mode-toggle', className].filter(Boolean).join(' ')}
      data-mode={isDarkMode ? 'dark' : 'light'}
      onClick={handleToggle}
      type="button"
    >
      <span className="theme-mode-toggle__label">
        {isDarkMode ? 'NIGHTMODE' : 'DAYMODE'}
      </span>

      <span className="theme-mode-toggle__thumb" aria-hidden="true">
        <span className="theme-mode-toggle__icon theme-mode-toggle__icon--moon">
          <span className="theme-mode-toggle__moon" />
          <span className="theme-mode-toggle__star theme-mode-toggle__star--1" />
          <span className="theme-mode-toggle__star theme-mode-toggle__star--2" />
          <span className="theme-mode-toggle__star theme-mode-toggle__star--3" />
        </span>

        <span className="theme-mode-toggle__icon theme-mode-toggle__icon--sun">
          <span className="theme-mode-toggle__sun-core" />
          <span className="theme-mode-toggle__sun-rays">
            {SUN_RAYS.map((ray) => (
              <span
                className={`theme-mode-toggle__ray theme-mode-toggle__ray--${ray}`}
                key={ray}
              />
            ))}
          </span>
        </span>
      </span>
    </button>
  );
}
