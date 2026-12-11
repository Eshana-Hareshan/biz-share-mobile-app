import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Appearance, useColorScheme as useSystemColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type ThemeMode = "light" | "dark" | "system";
export type AutoSwipeIntervalSec = 3 | 5 | 8;

export interface AppColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  card: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  inputBg: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  tabBarBg: string;
  tabIndicator: string;
  statusBarStyle: "dark-content" | "light-content";
}

export const LIGHT_APP_COLORS: AppColors = {
  background: "#FFFFFF",
  surface: "#F8FAF8",
  surfaceAlt: "#F1F5F2",
  card: "#FFFFFF",
  border: "#EAEFEA",
  text: "#172B24",
  textSecondary: "#4B5563",
  textMuted: "#888888",
  primary: "#159B62",
  primarySoft: "#EAF6EE",
  primaryText: "#173D2C",
  inputBg: "#F5F7F5",
  danger: "#D9534F",
  dangerSoft: "#FDECEC",
  warning: "#D97706",
  warningSoft: "#FFFBEB",
  tabBarBg: "#FFFFFF",
  tabIndicator: "#EAF6EE",
  statusBarStyle: "dark-content",
};

export const DARK_APP_COLORS: AppColors = {
  background: "#0D1512",
  surface: "#15211C",
  surfaceAlt: "#1B2A24",
  card: "#15211C",
  border: "#253830",
  text: "#F1F7F4",
  textSecondary: "#B8C7BF",
  textMuted: "#83968D",
  primary: "#1BB573",
  primarySoft: "#163327",
  primaryText: "#BCEAD4",
  inputBg: "#1A2822",
  danger: "#F87171",
  dangerSoft: "#351B1B",
  warning: "#FBBF24",
  warningSoft: "#2F2614",
  tabBarBg: "#111B17",
  tabIndicator: "#1C3228",
  statusBarStyle: "light-content",
};

interface StoredSettings {
  themeMode: ThemeMode;
  autoSwipePosts: boolean;
  autoSwipeIntervalSec: AutoSwipeIntervalSec;
  notificationsEnabled: boolean;
  nearbyUpdatesEnabled: boolean;
}

const DEFAULT_SETTINGS: StoredSettings = {
  themeMode: "light",
  autoSwipePosts: true,
  autoSwipeIntervalSec: 5,
  notificationsEnabled: true,
  nearbyUpdatesEnabled: true,
};

const STORAGE_KEY = "@bizshare_app_settings_v1";

interface AppThemeContextValue {
  themeMode: ThemeMode;
  resolvedScheme: "light" | "dark";
  isDark: boolean;
  colors: AppColors;
  autoSwipePosts: boolean;
  autoSwipeIntervalSec: AutoSwipeIntervalSec;
  notificationsEnabled: boolean;
  nearbyUpdatesEnabled: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  toggleLightDark: () => void;
  setAutoSwipePosts: (enabled: boolean) => void;
  setAutoSwipeIntervalSec: (seconds: AutoSwipeIntervalSec) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setNearbyUpdatesEnabled: (enabled: boolean) => void;
  resetSettings: () => Promise<void>;
}

const AppThemeContext = createContext<AppThemeContextValue>({
  themeMode: "light",
  resolvedScheme: "light",
  isDark: false,
  colors: LIGHT_APP_COLORS,
  autoSwipePosts: true,
  autoSwipeIntervalSec: 5,
  notificationsEnabled: true,
  nearbyUpdatesEnabled: true,
  setThemeMode: () => {},
  toggleLightDark: () => {},
  setAutoSwipePosts: () => {},
  setAutoSwipeIntervalSec: () => {},
  setNotificationsEnabled: () => {},
  setNearbyUpdatesEnabled: () => {},
  resetSettings: async () => {},
});

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const [settings, setSettings] = useState<StoredSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        try {
          const parsed = JSON.parse(raw);
          setSettings((prev) => ({
            ...prev,
            ...parsed,
          }));
        } catch {
          // ignore malformed storage
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  const persistSettings = (updater: (prev: StoredSettings) => StoredSettings) => {
    setSettings((prev) => {
      const next = updater(prev);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const resolvedScheme: "light" | "dark" =
    settings.themeMode === "system"
      ? systemScheme === "dark"
        ? "dark"
        : "light"
      : settings.themeMode;

  useEffect(() => {
    try {
      if (typeof Appearance.setColorScheme === "function") {
        Appearance.setColorScheme(
          settings.themeMode === "system" ? "unspecified" : settings.themeMode
        );
      }
    } catch {
      // ignore on platforms without setColorScheme
    }
  }, [settings.themeMode]);

  const value = useMemo<AppThemeContextValue>(() => {
    const isDark = resolvedScheme === "dark";
    return {
      themeMode: settings.themeMode,
      resolvedScheme,
      isDark,
      colors: isDark ? DARK_APP_COLORS : LIGHT_APP_COLORS,
      autoSwipePosts: settings.autoSwipePosts,
      autoSwipeIntervalSec: settings.autoSwipeIntervalSec,
      notificationsEnabled: settings.notificationsEnabled,
      nearbyUpdatesEnabled: settings.nearbyUpdatesEnabled,
      setThemeMode: (mode) =>
        persistSettings((prev) => ({ ...prev, themeMode: mode })),
      toggleLightDark: () =>
        persistSettings((prev) => ({
          ...prev,
          themeMode: isDark ? "light" : "dark",
        })),
      setAutoSwipePosts: (enabled) =>
        persistSettings((prev) => ({ ...prev, autoSwipePosts: enabled })),
      setAutoSwipeIntervalSec: (seconds) =>
        persistSettings((prev) => ({ ...prev, autoSwipeIntervalSec: seconds })),
      setNotificationsEnabled: (enabled) =>
        persistSettings((prev) => ({ ...prev, notificationsEnabled: enabled })),
      setNearbyUpdatesEnabled: (enabled) =>
        persistSettings((prev) => ({ ...prev, nearbyUpdatesEnabled: enabled })),
      resetSettings: async () => {
        setSettings(DEFAULT_SETTINGS);
        await AsyncStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(DEFAULT_SETTINGS)
        ).catch(() => {});
      },
    };
  }, [settings, resolvedScheme]);

  return (
    <AppThemeContext.Provider value={value}>
      {children}
    </AppThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(AppThemeContext);
}
