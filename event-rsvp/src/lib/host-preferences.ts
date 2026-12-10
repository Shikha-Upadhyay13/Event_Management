export const HOST_PREFERENCES_KEY = "gc-host-preferences";

export type HostPreferences = {
  emailDigestReplies: boolean;
  emailSecurityAlerts: boolean;
  assistantTips: boolean;
  compactSidebar: boolean;
  digestPhone: string;
};

export const defaultHostPreferences: HostPreferences = {
  emailDigestReplies: true,
  emailSecurityAlerts: true,
  assistantTips: true,
  compactSidebar: false,
  digestPhone: "",
};

export function readHostPreferences(): HostPreferences {
  if (typeof window === "undefined") {
    return defaultHostPreferences;
  }
  try {
    const raw = window.localStorage.getItem(HOST_PREFERENCES_KEY);
    if (!raw) {
      return defaultHostPreferences;
    }
    const parsed = JSON.parse(raw) as Partial<HostPreferences>;
    return { ...defaultHostPreferences, ...parsed };
  } catch {
    return defaultHostPreferences;
  }
}

export const HOST_PREFERENCES_EVENT = "gc-host-preferences";

export function writeHostPreferences(next: HostPreferences) {
  try {
    window.localStorage.setItem(HOST_PREFERENCES_KEY, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent(HOST_PREFERENCES_EVENT, { detail: next }),
    );
  } catch {
    /* ignore */
  }
}
