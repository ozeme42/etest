import React, { createContext, useContext, useState, useEffect } from 'react';
import { syncNativeStatusBar } from '../services/nativeMobileService';

const ThemeContext = createContext();

export const THEMES = {
  LIGHT: 'light',
  DARK: 'dark'
};

export const FONT_SCALES = {
  NORMAL: 'normal',
  LARGE: 'large'
};

const STORAGE_KEY = 'etest_theme';
const FONT_SCALE_KEY = 'etest_font_scale';

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEY);
      if (savedTheme === THEMES.DARK || savedTheme === THEMES.LIGHT) {
        return savedTheme;
      }
      // Fallback: Check system preference
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return THEMES.DARK;
      }
    } catch (e) {
      console.warn('Could not read theme from localStorage:', e);
    }
    return THEMES.LIGHT;
  });

  const [fontScale, setFontScaleState] = useState(() => {
    try {
      const saved = localStorage.getItem(FONT_SCALE_KEY);
      if (saved === FONT_SCALES.LARGE || saved === FONT_SCALES.NORMAL) {
        return saved;
      }
    } catch (e) {
      console.warn('Could not read font scale from localStorage:', e);
    }
    return FONT_SCALES.NORMAL;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      console.warn('Could not save theme to localStorage:', e);
    }

    const root = document.documentElement;
    const body = document.body;

    root.setAttribute('data-theme', theme);
    body.setAttribute('data-theme', theme);

    if (theme === THEMES.DARK) {
      root.classList.add('dark');
      root.classList.remove('light');
      body.classList.add('dark');
      body.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
      body.classList.add('light');
      body.classList.remove('dark');
    }

    syncNativeStatusBar(theme === THEMES.DARK);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(FONT_SCALE_KEY, fontScale);
    } catch (e) {
      console.warn('Could not save font scale to localStorage:', e);
    }

    const root = document.documentElement;
    const body = document.body;
    root.setAttribute('data-font-scale', fontScale);
    body.setAttribute('data-font-scale', fontScale);
  }, [fontScale]);

  const toggleTheme = () => {
    setThemeState(prev => (prev === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK));
  };

  const setTheme = (newTheme) => {
    if (newTheme === THEMES.DARK || newTheme === THEMES.LIGHT) {
      setThemeState(newTheme);
    }
  };

  const isDark = theme === THEMES.DARK;
  const isLargeText = fontScale === FONT_SCALES.LARGE;

  const setFontScale = (newScale) => {
    if (newScale === FONT_SCALES.LARGE || newScale === FONT_SCALES.NORMAL) {
      setFontScaleState(newScale);
    }
  };

  const cycleFontScale = () => {
    setFontScaleState(prev => (prev === FONT_SCALES.LARGE ? FONT_SCALES.NORMAL : FONT_SCALES.LARGE));
  };

  return (
    <ThemeContext.Provider value={{
      theme,
      isDark,
      toggleTheme,
      setTheme,
      fontScale,
      setFontScale,
      cycleFontScale,
      isLargeText
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
