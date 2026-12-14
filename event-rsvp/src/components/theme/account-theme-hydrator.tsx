"use client";

import { useEffect } from "react";
import { useTheme } from "@/components/theme/theme-provider";
import {
  readHostPreferences,
  writeHostPreferences,
} from "@/lib/host-preferences";
import type { ThemePreference } from "@/lib/theme";

/** Apply account theme once on host shell mount so it follows the signed-in user. */
export function AccountThemeHydrator({
  theme,
}: {
  theme: ThemePreference | null;
}) {
  const { setTheme } = useTheme();

  useEffect(() => {
    if (!theme) return;
    setTheme(theme);
    const local = readHostPreferences();
    writeHostPreferences({ ...local, theme });
  }, [theme, setTheme]);

  return null;
}
