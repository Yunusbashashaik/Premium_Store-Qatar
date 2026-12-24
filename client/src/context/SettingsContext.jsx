import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_SETTINGS } from "../data/defaultSettings.js";
import { fetchPublicSettings, getCachedPublicSettings } from "../lib/adminApi.js";

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  refreshSettings: async () => {},
});

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(
    () => getCachedPublicSettings() || DEFAULT_SETTINGS,
  );

  const refreshSettings = useCallback(async () => {
    try {
      const next = await fetchPublicSettings();
      if (next) setSettings(next);
    } catch {
      /* keep last known settings */
    }
  }, []);

  useEffect(() => {
    refreshSettings();
    const onUpdate = () => {
      refreshSettings();
    };
    // Refresh open storefronts as well as the admin's own tab.
    const poll = () => {
      if (!document.hidden) refreshSettings();
    };
    const interval = window.setInterval(poll, 30000);
    document.addEventListener("visibilitychange", poll);
    window.addEventListener("gs:settings-updated", onUpdate);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", poll);
      window.removeEventListener("gs:settings-updated", onUpdate);
    };
  }, [refreshSettings]);

  const value = useMemo(
    () => ({ settings, refreshSettings }),
    [settings, refreshSettings],
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
