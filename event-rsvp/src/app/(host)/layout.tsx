import { redirect } from "next/navigation";
import { getAccountHostPreferencesDetail } from "@/actions/preferences";
import { auth, signOut } from "@/auth";
import { HostShell } from "@/components/host/host-shell";
import { AccountThemeHydrator } from "@/components/theme/account-theme-hydrator";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";

export default async function HostLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  if (!session.user.twoFactorVerified && session.user.id) {
    const gated = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { twoFactorEnabled: true },
      }),
    );
    if (gated?.twoFactorEnabled) {
      redirect("/login/2fa");
    }
  }

  const accountPrefs = session.user.id
    ? await getAccountHostPreferencesDetail(session.user.id)
    : null;
  const accountTheme =
    accountPrefs?.hasTheme ? accountPrefs.preferences.theme : null;

  async function signOutAction() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <HostShell
      userName={session.user.name || "Host workspace"}
      userEmail={session.user.email || ""}
      signOutAction={signOutAction}
    >
      <AccountThemeHydrator theme={accountTheme} />
      {children}
    </HostShell>
  );
}
