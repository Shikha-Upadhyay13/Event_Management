import {
  DEFAULT_THEME_PREFERENCE,
  THEME_STORAGE_KEY,
  isThemePreference,
  type ThemePreference,
} from "@/lib/theme";

export const HOST_PREFERENCES_KEY = "gc-host-preferences";

export type HostPreferences = {
  emailDigestReplies: boolean;
  emailSecurityAlerts: boolean;
  assistantTips: boolean;
  compactSidebar: boolean;
  digestPhone: string;
  theme: ThemePreference;
};

export const defaultHostPreferences: HostPreferences = {
  emailDigestReplies: true,
  emailSecurityAlerts: true,
  assistantTips: true,
  compactSidebar: false,
  digestPhone: "",
  theme: DEFAULT_THEME_PREFERENCE,
};

export function preferencesHaveTheme(value: unknown): boolean {
  return Boolean(
    value &&
      typeof value === "object" &&
      "theme" in value &&
      isThemePreference((value as { theme: unknown }).theme),
  );
}

export function parseHostPreferences(value: unknown): HostPreferences {
  if (!value || typeof value !== "object") {
    return { ...defaultHostPreferences };
  }
  const raw = value as Partial<HostPreferences>;
  return {
    emailDigestReplies:
      typeof raw.emailDigestReplies === "boolean"
        ? raw.emailDigestReplies
        : defaultHostPreferences.emailDigestReplies,
    emailSecurityAlerts:
      typeof raw.emailSecurityAlerts === "boolean"
        ? raw.emailSecurityAlerts
        : defaultHostPreferences.emailSecurityAlerts,
    assistantTips:
      typeof raw.assistantTips === "boolean"
        ? raw.assistantTips
        : defaultHostPreferences.assistantTips,
    compactSidebar:
      typeof raw.compactSidebar === "boolean"
        ? raw.compactSidebar
        : defaultHostPreferences.compactSidebar,
    digestPhone:
      typeof raw.digestPhone === "string"
        ? raw.digestPhone
        : defaultHostPreferences.digestPhone,
    theme: isThemePreference(raw.theme)
      ? raw.theme
      : defaultHostPreferences.theme,
  };
}

function readStoredTheme(): ThemePreference {
  if (typeof window === "undefined") {
    return DEFAULT_THEME_PREFERENCE;
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(stored)) {
      return stored;
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_THEME_PREFERENCE;
}

export function readHostPreferences(): HostPreferences {
  if (typeof window === "undefined") {
    return { ...defaultHostPreferences };
  }
  try {
    const raw = window.localStorage.getItem(HOST_PREFERENCES_KEY);
    if (!raw) {
      return { ...defaultHostPreferences, theme: readStoredTheme() };
    }
    const parsed = parseHostPreferences(JSON.parse(raw) as unknown);
    if (!preferencesHaveTheme(JSON.parse(raw) as unknown)) {
      return { ...parsed, theme: readStoredTheme() };
    }
    return parsed;
  } catch {
    return { ...defaultHostPreferences, theme: readStoredTheme() };
  }
}

export const HOST_PREFERENCES_EVENT = "gc-host-preferences";

export function writeHostPreferences(next: HostPreferences) {
  try {
    window.localStorage.setItem(HOST_PREFERENCES_KEY, JSON.stringify(next));
    window.localStorage.setItem(THEME_STORAGE_KEY, next.theme);
    window.dispatchEvent(
      new CustomEvent(HOST_PREFERENCES_EVENT, { detail: next }),
    );
  } catch {
    /* ignore */
  }
}

export function mergeHostPreferences(
  account: HostPreferences | null | undefined,
  local: HostPreferences,
  options?: { accountHasTheme?: boolean },
): HostPreferences {
  if (!account) {
    return local;
  }
  return {
    ...defaultHostPreferences,
    ...account,
    digestPhone: account.digestPhone.trim() || local.digestPhone,
    theme: options?.accountHasTheme ? account.theme : local.theme,
  };
}
