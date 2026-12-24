"use client";

import {
  useEffect,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Monitor, Moon, Sun } from "lucide-react";
import { updateHostPreferencesAction } from "@/actions/preferences";
import {
  DeleteAccountPanel,
  type AccountDeletionImpact,
} from "@/components/host/delete-account-panel";
import { PasswordSettings } from "@/components/host/password-settings";
import { ProfileForm } from "@/components/host/profile-form";
import { TwoFactorSettings } from "@/components/host/two-factor-settings";
import { WhatsAppIntegrationsPanel } from "@/components/host/whatsapp-integrations-panel";
import { useTheme } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import {
  defaultHostPreferences,
  mergeHostPreferences,
  readHostPreferences,
  writeHostPreferences,
  type HostPreferences,
} from "@/lib/host-preferences";
import type { WhatsAppOpsStatus } from "@/lib/whatsapp-ops";
import { cn } from "@/lib/utils";
import type { ThemePreference } from "@/lib/theme";

type SettingsSection =
  | "profile"
  | "appearance"
  | "authentication"
  | "sign-in"
  | "integrations"
  | "security"
  | "notifications";

type AuthMethod = {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
};

export function SettingsShell({
  email,
  name,
  emailVerified,
  accountCreatedAt,
  twoFactorEnabled,
  hasPassword,
  username,
  authMethods,
  whatsappStatus,
  deletionImpact,
  accountPreferences,
  accountHasTheme,
  signOutAction,
}: {
  email: string;
  name: string;
  emailVerified: boolean;
  accountCreatedAt: string | null;
  twoFactorEnabled: boolean;
  hasPassword: boolean;
  username: string;
  authMethods: AuthMethod[];
  whatsappStatus: WhatsAppOpsStatus;
  deletionImpact: AccountDeletionImpact;
  accountPreferences: HostPreferences | null;
  accountHasTheme: boolean;
  signOutAction: () => Promise<void>;
}) {
  const [section, setSection] = useState<SettingsSection>("profile");
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [prefs, setPrefs] = useState<HostPreferences>(
    accountPreferences ?? defaultHostPreferences,
  );
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [, startPrefsTransition] = useTransition();

  useEffect(() => {
    const local = readHostPreferences();
    const merged = mergeHostPreferences(accountPreferences, local, {
      accountHasTheme,
    });
    setPrefs(merged);
    writeHostPreferences(merged);
    setTheme(merged.theme);
    if (!accountPreferences) {
      startPrefsTransition(async () => {
        await updateHostPreferencesAction(merged);
      });
    }
  }, [accountPreferences, accountHasTheme, setTheme]);

  const nav = useMemo(
    () =>
      [
        { id: "profile" as const, label: "Profile" },
        { id: "appearance" as const, label: "Appearance" },
        { id: "authentication" as const, label: "Authentication" },
        { id: "sign-in" as const, label: "Sign-in methods" },
        { id: "integrations" as const, label: "Integrations" },
        { id: "security" as const, label: "Security" },
        { id: "notifications" as const, label: "Notifications" },
      ] satisfies Array<{ id: SettingsSection; label: string }>,
    [],
  );

  function updatePref<K extends keyof HostPreferences>(
    key: K,
    value: HostPreferences[K],
  ) {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      writeHostPreferences(next);
      setPrefsError(null);
      startPrefsTransition(async () => {
        const result = await updateHostPreferencesAction(next);
        if (result.error) {
          setPrefsError(result.error);
          return;
        }
        setPrefsSaved(true);
        window.setTimeout(() => setPrefsSaved(false), 1600);
      });
      return next;
    });
  }

  const themeOptions: Array<{
    id: ThemePreference;
    label: string;
    icon: typeof Sun;
  }> = [
    { id: "light", label: "Light", icon: Sun },
    { id: "system", label: "System", icon: Monitor },
    { id: "dark", label: "Dark", icon: Moon },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--background)] lg:flex-row">
      <aside className="relative flex flex-col border-b border-[var(--border)] bg-[var(--surface)]/90 px-5 py-6 backdrop-blur-xl lg:min-h-screen lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r lg:px-6 lg:py-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_top_left,var(--hero-glow),transparent_70%)]"
        />
        <p className="relative text-xs font-medium tracking-[0.16em] text-[var(--accent-hover)] uppercase">
          Workspace
        </p>
        <h1 className="relative mt-2 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--foreground)]">
          Settings
        </h1>
        <nav className="mt-6 flex gap-1 overflow-x-auto lg:flex-1 lg:flex-col lg:gap-0.5 lg:overflow-visible">
          {nav.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  "relative whitespace-nowrap rounded-lg px-3 py-2.5 text-left text-sm transition-colors lg:w-full",
                  active
                    ? "bg-[var(--surface)] font-semibold text-[var(--foreground)] shadow-[var(--shadow-sm)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]",
                )}
              >
                {active ? (
                  <span className="absolute top-1/2 left-0 hidden h-5 w-0.5 -translate-y-1/2 rounded-full bg-[var(--accent)] lg:block" />
                ) : null}
                {item.label}
              </button>
            );
          })}
        </nav>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex w-fit items-center text-sm font-medium text-[var(--accent-hover)] hover:underline lg:mt-auto lg:pt-8"
        >
          ← Back to events
        </Link>
      </aside>

      <div className="min-w-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
        {section === "profile" && (
          <SettingsPanel
            title="Profile"
            description="Your name is shown in the host shell and reply digests."
          >
            <ProfileForm email={email} name={name} />
          </SettingsPanel>
        )}

        {section === "appearance" && (
          <SettingsPanel
            title="Appearance"
            description="Light is the GatherCount system theme. Theme follows your account across devices."
          >
            <div className="space-y-8">
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">
                  Theme
                </p>
                <div className="mt-3 inline-flex w-full max-w-lg rounded-full border border-[var(--border)] bg-[var(--surface-muted)] p-1">
                  {themeOptions.map((option) => {
                    const Icon = option.icon;
                    const selected = theme === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setTheme(option.id);
                          updatePref("theme", option.id);
                        }}
                        className={cn(
                          "flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm transition-colors",
                          selected
                            ? "bg-[var(--surface)] font-semibold text-[var(--foreground)] shadow-[var(--shadow-sm)]"
                            : "text-[var(--muted)] hover:text-[var(--foreground)]",
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-sm text-[var(--muted)]">
                  Showing {resolvedTheme}
                  {theme === "light" ? " · system default" : ""}
                  {theme === "system" ? " · system uses light" : ""}.
                </p>
              </div>

              <SettingsRow
                title="Compact sidebar"
                description="Tighter navigation spacing on large screens."
                action={
                  <Toggle
                    checked={prefs.compactSidebar}
                    onChange={(next) => updatePref("compactSidebar", next)}
                    label="Compact sidebar"
                  />
                }
              />
              {prefsSaved ? (
                <FormMessage message="Preference saved to your account" />
              ) : null}
            </div>
          </SettingsPanel>
        )}

        {section === "authentication" && (
          <SettingsPanel
            title="Authentication"
            description="Account identity used for host access. Sign-in methods live in their own section."
          >
            <div className="divide-y divide-[var(--border)]">
              <MetaRow label="Email" value={email || "—"} />
              <MetaRow
                label="Email status"
                value={emailVerified ? "Verified" : "Pending verification"}
              />
              <MetaRow
                label="Account created"
                value={
                  accountCreatedAt
                    ? new Date(accountCreatedAt).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "—"
                }
              />
              <MetaRow
                label="Session"
                value="Signed JWT cookie on this browser"
              />
            </div>
          </SettingsPanel>
        )}

        {section === "sign-in" && (
          <SettingsPanel
            title="Sign-in methods"
            description="Providers available on this deployment. Enablement is controlled by environment configuration."
          >
            {username ? (
              <p className="mb-4 text-sm text-[var(--muted)]">
                Username:{" "}
                <span className="font-medium text-[var(--foreground)]">
                  {username}
                </span>
              </p>
            ) : null}
            <div className="mb-6">
              <PasswordSettings hasPassword={hasPassword} />
            </div>
            <div className="divide-y divide-[var(--border)]">
              {authMethods.map((method) => (
                <div
                  key={method.id}
                  className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--foreground)]">
                      {method.label}
                    </p>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {method.description}
                    </p>
                  </div>
                  <StatusPill on={method.enabled} />
                </div>
              ))}
            </div>
          </SettingsPanel>
        )}

        {section === "integrations" && (
          <SettingsPanel
            title="WhatsApp Cloud"
            description="Optional Meta Cloud API for sending reply digests from an event. Copy and wa.me share work without this."
          >
            <WhatsAppIntegrationsPanel
              status={whatsappStatus}
              digestPhone={prefs.digestPhone}
              onDigestPhoneChange={(phone) => updatePref("digestPhone", phone)}
            />
          </SettingsPanel>
        )}

        {section === "security" && (
          <div className="space-y-6">
            <SettingsPanel
              title="Two-factor authentication"
              description="Require a TOTP code from an authenticator app after you sign in."
            >
              <TwoFactorSettings enabled={twoFactorEnabled} />
            </SettingsPanel>

            <SettingsPanel
              title="Session"
              description="Keep your username and password private, and lock shared devices."
            >
              <div className="space-y-5">
                <p className="text-sm text-[var(--muted)]">
                  You are signed in on this browser. Signing out clears only this
                  device’s session cookie.
                </p>
                <ul className="space-y-3 text-sm text-[var(--muted)]">
                  <li className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                    Keep your host inbox private and devices locked.
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                    Rotate invite tokens if a guest link spreads too far.
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                    Guest invite pages are public by design — keep contracts off them.
                  </li>
                </ul>
                <form
                  action={signOutAction}
                  className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">
                      Sign out of this device
                    </p>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      Ends your current host session immediately.
                    </p>
                  </div>
                  <Button type="submit" variant="outline">
                    Sign out
                  </Button>
                </form>
              </div>
            </SettingsPanel>

            <SettingsPanel
              title="Danger zone"
              description="Permanent account deletion. Archive finished events first if you only want them off your dashboard."
              tone="danger"
            >
              <DeleteAccountPanel
                email={email}
                twoFactorEnabled={twoFactorEnabled}
                impact={deletionImpact}
              />
            </SettingsPanel>
          </div>
        )}

        {section === "notifications" && (
          <SettingsPanel
            title="Notifications"
            description="Saved to your GatherCount account and mirrored on this device."
          >
            <div className="divide-y divide-[var(--border)]">
              <SettingsRow
                title="Reply digest emails"
                description="Allow emailing RSVP summary digests when delivery is configured."
                action={
                  <Toggle
                    checked={prefs.emailDigestReplies}
                    onChange={(next) => updatePref("emailDigestReplies", next)}
                    label="Reply digest emails"
                  />
                }
              />
              <SettingsRow
                title="Security alerts"
                description="Email when 2FA is turned on/off or primary host is transferred. Needs AUTH_RESEND_KEY."
                action={
                  <Toggle
                    checked={prefs.emailSecurityAlerts}
                    onChange={(next) => updatePref("emailSecurityAlerts", next)}
                    label="Security alerts"
                  />
                }
              />
              <SettingsRow
                title="Assistant tips"
                description="Starter prompts in the Chat assistant empty state."
                action={
                  <Toggle
                    checked={prefs.assistantTips}
                    onChange={(next) => updatePref("assistantTips", next)}
                    label="Assistant tips"
                  />
                }
              />
            </div>
            {prefsError ? (
              <div className="mt-4">
                <FormMessage message={prefsError} tone="error" />
              </div>
            ) : null}
            {prefsSaved ? (
              <div className="mt-4">
                <FormMessage message="Preference saved to your account" />
              </div>
            ) : null}
          </SettingsPanel>
        )}
      </div>
    </div>
  );
}

function SettingsPanel({
  title,
  description,
  children,
  tone = "default",
}: {
  title: string;
  description: string;
  children: ReactNode;
  tone?: "default" | "danger";
}) {
  return (
    <section
      className={cn(
        "rounded-3xl border bg-[var(--surface)]/90 px-5 py-6 shadow-[var(--shadow-sm)] sm:px-7 sm:py-7",
        tone === "danger"
          ? "border-[var(--danger)]/35"
          : "border-[var(--border)]",
      )}
    >
      <header className="mb-6 max-w-2xl">
        <h2
          className={cn(
            "font-[family-name:var(--font-display)] text-2xl",
            tone === "danger"
              ? "text-[var(--danger)]"
              : "text-[var(--foreground)]",
          )}
        >
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
          {description}
        </p>
      </header>
      {children}
    </section>
  );
}

function SettingsRow({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0 max-w-xl">
        <p className="text-sm font-medium text-[var(--foreground)]">{title}</p>
        <p className="mt-1 text-sm text-[var(--muted)]">{description}</p>
      </div>
      {action}
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="break-all text-sm font-medium text-[var(--foreground)] sm:text-right">
        {value}
      </p>
    </div>
  );
}

function StatusPill({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
        on
          ? "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
          : "bg-[var(--surface-muted)] text-[var(--muted)]",
      )}
    >
      {on ? "Available" : "Off"}
    </span>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-12 shrink-0 rounded-full transition-colors",
        checked ? "bg-[var(--accent)]" : "bg-[var(--surface-strong)]",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-transform",
          checked ? "left-[1.35rem]" : "left-0.5",
        )}
      />
    </button>
  );
}
