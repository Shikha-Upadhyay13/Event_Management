"use client";

import { useEffect, useMemo, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { ProfileForm } from "@/components/host/profile-form";
import { useTheme } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormMessage } from "@/components/ui/form-message";
import {
  defaultHostPreferences,
  readHostPreferences,
  writeHostPreferences,
  type HostPreferences,
} from "@/lib/host-preferences";
import { cn } from "@/lib/utils";
import type { ThemePreference } from "@/lib/theme";

type SettingsSection =
  | "profile"
  | "appearance"
  | "authentication"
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
  authMethods,
  signOutAction,
}: {
  email: string;
  name: string;
  emailVerified: boolean;
  accountCreatedAt: string | null;
  authMethods: AuthMethod[];
  signOutAction: () => Promise<void>;
}) {
  const [section, setSection] = useState<SettingsSection>("profile");
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [prefs, setPrefs] = useState<HostPreferences>(defaultHostPreferences);
  const [prefsSaved, setPrefsSaved] = useState(false);

  useEffect(() => {
    setPrefs(readHostPreferences());
  }, []);

  const nav = useMemo(
    () =>
      [
        { id: "profile" as const, label: "Profile", hint: "Name & email" },
        {
          id: "appearance" as const,
          label: "Appearance",
          hint: "Theme & density",
        },
        {
          id: "authentication" as const,
          label: "Authentication",
          hint: "Sign-in methods",
        },
        {
          id: "security" as const,
          label: "Security",
          hint: "Sessions & access",
        },
        {
          id: "notifications" as const,
          label: "Notifications",
          hint: "Email & tips",
        },
      ] satisfies Array<{
        id: SettingsSection;
        label: string;
        hint: string;
      }>,
    [],
  );

  function updatePref<K extends keyof HostPreferences>(
    key: K,
    value: HostPreferences[K],
  ) {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      writeHostPreferences(next);
      return next;
    });
    setPrefsSaved(true);
    window.setTimeout(() => setPrefsSaved(false), 1600);
  }

  const themeOptions: Array<{
    id: ThemePreference;
    label: string;
    description: string;
    icon: typeof Sun;
  }> = [
    {
      id: "system",
      label: "System",
      description: "Match your device",
      icon: Monitor,
    },
    {
      id: "light",
      label: "Light",
      description: "Warm ivory surfaces",
      icon: Sun,
    },
    {
      id: "dark",
      label: "Dark",
      description: "Low-glare evenings",
      icon: Moon,
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 lg:flex-row lg:gap-8">
      <aside className="lg:w-56 lg:shrink-0">
        <div className="mb-4">
          <h1 className="font-[family-name:var(--font-display)] text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Host account, appearance, and security for this workspace.
          </p>
        </div>
        <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {nav.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={cn(
                "min-w-[9.5rem] rounded-lg px-3 py-2 text-left transition-colors lg:min-w-0",
                section === item.id
                  ? "gc-chip-active"
                  : "gc-chip text-[var(--muted)]",
              )}
            >
              <span className="block text-sm font-medium">{item.label}</span>
              <span className="mt-0.5 hidden text-xs opacity-80 lg:block">
                {item.hint}
              </span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1 space-y-4">
        {section === "profile" && (
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>
                How your name appears across the host workspace and digests.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProfileForm email={email} name={name} />
            </CardContent>
          </Card>
        )}

        {section === "appearance" && (
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Choose System (default), Light, or Dark. Applies across GatherCount
                on this device.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-3 sm:grid-cols-3">
                {themeOptions.map((option) => {
                  const Icon = option.icon;
                  const selected = theme === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setTheme(option.id)}
                      className={cn(
                        "rounded-xl border p-4 text-left transition-colors",
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[var(--shadow-sm)]"
                          : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]",
                      )}
                    >
                      <Icon
                        className={cn(
                          "mb-3 h-5 w-5",
                          selected
                            ? "text-[var(--accent-hover)]"
                            : "text-[var(--muted)]",
                        )}
                      />
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        {option.label}
                        {option.id === "system" ? (
                          <span className="ml-1.5 text-xs font-normal text-[var(--muted)]">
                            default
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {option.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--muted)]">
                Currently showing{" "}
                <span className="font-medium text-[var(--foreground)]">
                  {resolvedTheme}
                </span>{" "}
                mode
                {theme === "system" ? " from your system preference" : ""}.
              </div>

              <div className="flex items-start justify-between gap-4 border-t border-[var(--border)] pt-5">
                <div>
                  <p className="text-sm font-medium text-[var(--foreground)]">
                    Compact sidebar
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Prefer denser nav spacing on large screens. Stored on this
                    device.
                  </p>
                </div>
                <Toggle
                  checked={prefs.compactSidebar}
                  onChange={(next) => updatePref("compactSidebar", next)}
                  label="Compact sidebar"
                />
              </div>
              {prefsSaved ? (
                <FormMessage message="Preference saved on this device" />
              ) : null}
            </CardContent>
          </Card>
        )}

        {section === "authentication" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Authentication</CardTitle>
                <CardDescription>
                  How you sign in to GatherCount. Email is the account key for
                  this workspace.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <InfoRow label="Signed-in email" value={email || "—"} />
                  <InfoRow
                    label="Email status"
                    value={emailVerified ? "Verified" : "Pending verification"}
                  />
                  <InfoRow
                    label="Account created"
                    value={
                      accountCreatedAt
                        ? new Date(accountCreatedAt).toLocaleDateString(
                            undefined,
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            },
                          )
                        : "—"
                    }
                  />
                  <InfoRow
                    label="Session type"
                    value="Signed JWT session (browser cookie)"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sign-in methods</CardTitle>
                <CardDescription>
                  Methods enabled for this deployment. Passwordless email is the
                  default when Resend is configured.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {authMethods.map((method) => (
                  <div
                    key={method.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[var(--border)] px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[var(--foreground)]">
                        {method.label}
                      </p>
                      <p className="mt-0.5 text-sm text-[var(--muted)]">
                        {method.description}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-md px-2 py-1 text-xs font-medium",
                        method.enabled
                          ? "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                          : "bg-[var(--surface-muted)] text-[var(--muted)]",
                      )}
                    >
                      {method.enabled ? "Available" : "Not configured"}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {section === "security" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Security</CardTitle>
                <CardDescription>
                  Session controls and host-side safeguards. GatherCount is
                  passwordless — protect the inbox that receives magic links.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--muted)]">
                  You are signed in on this browser. Signing out clears the
                  session cookie for this device only.
                </div>

                <div className="space-y-3">
                  <SecurityTip
                    title="Protect your host inbox"
                    body="Anyone with access to your email can request a magic link. Use a private account and device lock."
                  />
                  <SecurityTip
                    title="Rotate invite links when needed"
                    body="If a guest link is shared too widely, rotate the invite token from the event Invite tab."
                  />
                  <SecurityTip
                    title="Keep guest RSVP pages public by design"
                    body="Invite pages are meant for guests — do not put private vendor contracts on the public invite."
                  />
                </div>

                <form action={signOutAction} className="border-t border-[var(--border)] pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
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
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="border-[var(--danger)]/40">
              <CardHeader>
                <CardTitle className="text-[var(--danger)]">
                  Danger zone
                </CardTitle>
                <CardDescription>
                  Account deletion is not self-serve yet. Contact support if you
                  need a workspace wiped from production.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button type="button" variant="danger" disabled>
                  Delete account (coming soon)
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {section === "notifications" && (
          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>
                Preferences for digests and in-product tips. Stored on this
                device until account sync ships.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <PrefRow
                title="Reply digest emails"
                description="When email delivery is configured, prefer emailing RSVP summary digests to your host inbox."
                checked={prefs.emailDigestReplies}
                onChange={(next) => updatePref("emailDigestReplies", next)}
              />
              <PrefRow
                title="Security alerts"
                description="Reminders about sign-in and invite-link hygiene in the host shell."
                checked={prefs.emailSecurityAlerts}
                onChange={(next) => updatePref("emailSecurityAlerts", next)}
              />
              <PrefRow
                title="Assistant tips"
                description="Occasional starter prompts in the Chat assistant empty state."
                checked={prefs.assistantTips}
                onChange={(next) => updatePref("assistantTips", next)}
              />
              {prefsSaved ? (
                <FormMessage message="Preference saved on this device" />
              ) : null}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] px-3 py-2.5">
      <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
        {label}
      </p>
      <p className="mt-1 break-all text-sm font-medium text-[var(--foreground)]">
        {value}
      </p>
    </div>
  );
}

function SecurityTip({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] px-4 py-3">
      <p className="text-sm font-medium text-[var(--foreground)]">{title}</p>
      <p className="mt-1 text-sm text-[var(--muted)]">{body}</p>
    </div>
  );
}

function PrefRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-5 last:border-b-0 last:pb-0">
      <div>
        <p className="text-sm font-medium text-[var(--foreground)]">{title}</p>
        <p className="mt-1 text-sm text-[var(--muted)]">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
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
        "relative h-7 w-12 shrink-0 rounded-full border transition-colors",
        checked
          ? "border-[var(--accent)] bg-[var(--accent)]"
          : "border-[var(--border-strong)] bg-[var(--surface-muted)]",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-[var(--surface)] shadow-sm transition-transform",
          checked ? "left-6" : "left-0.5",
        )}
      />
    </button>
  );
}
