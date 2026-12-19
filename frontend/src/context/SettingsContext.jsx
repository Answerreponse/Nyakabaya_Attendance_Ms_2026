import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import settingsService from '../services/settingsService.js';
import i18n, { LANGUAGE_STORAGE_KEY } from '../translations/i18n.js';
import { THEME_STORAGE_KEY, useTheme } from './ThemeContext.jsx';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const { setTheme } = useTheme();
  const [settings, setSettings] = useState(null);

  const loadSettings = useCallback(async () => {
    try {
      const result = await settingsService.getPublic();
      setSettings(result);
    } catch {
      setSettings({});
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (!settings) return;
    if (settings.system_name) document.title = settings.system_name;
    if (settings.default_language && !localStorage.getItem(LANGUAGE_STORAGE_KEY)) {
      i18n.changeLanguage(settings.default_language);
    }
    if (settings.default_theme && !localStorage.getItem(THEME_STORAGE_KEY)) {
      setTheme(settings.default_theme);
    }
  }, [settings, setTheme]);

  const value = useMemo(
    () => ({
      settings,
      refreshSettings: loadSettings,
      currentYear: Number(settings?.current_attendance_year) || new Date().getFullYear(),
    }),
    [settings, loadSettings]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within SettingsProvider');
  return context;
}

export default SettingsContext;
