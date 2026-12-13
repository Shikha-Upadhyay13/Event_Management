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
  };
}

export function readHostPreferences(): HostPreferences {
  if (typeof window === "undefined") {
    return { ...defaultHostPreferences };
  }
  try {
    const raw = window.localStorage.getItem(HOST_PREFERENCES_KEY);
    if (!raw) {
      return { ...defaultHostPreferences };
    }
    return parseHostPreferences(JSON.parse(raw) as unknown);
  } catch {
    return { ...defaultHostPreferences };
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

export function mergeHostPreferences(
  account: HostPreferences | null | undefined,
  local: HostPreferences,
): HostPreferences {
  if (!account) {
    return local;
  }
  return {
    ...defaultHostPreferences,
    ...account,
    // Prefer non-empty digest phone from either side
    digestPhone: account.digestPhone.trim() || local.digestPhone,
  };
}
