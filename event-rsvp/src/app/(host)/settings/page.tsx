import { auth, signOut } from "@/auth";
import { getAccountHostPreferencesDetail } from "@/actions/preferences";
import { SettingsShell } from "@/components/host/settings-shell";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";
import { whatsappOpsStatus } from "@/lib/whatsapp-ops";

export default async function SettingsPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const user = userId
    ? await withDbRetry(() =>
        prisma.user.findUnique({
          where: { id: userId },
          select: {
            email: true,
            name: true,
            username: true,
            passwordHash: true,
            emailVerified: true,
            createdAt: true,
            twoFactorEnabled: true,
          },
        }),
      )
    : null;

  const deletionImpact = userId
    ? await withDbRetry(async () => {
        const [ownedEventCount, guestResponseCount, sharedMembershipCount] =
          await Promise.all([
            prisma.event.count({ where: { hostId: userId } }),
            prisma.guestResponse.count({
              where: { invite: { event: { hostId: userId } } },
            }),
            prisma.eventMember.count({
              where: {
                userId,
                event: { hostId: { not: userId } },
              },
            }),
          ]);
        return {
          ownedEventCount,
          guestResponseCount,
          sharedMembershipCount,
        };
      })
    : {
        ownedEventCount: 0,
        guestResponseCount: 0,
        sharedMembershipCount: 0,
      };

  const authMethods = [
    {
      id: "password",
      label: "Username and password",
      description: "Standard host sign-in. Required for the planner workspace.",
      enabled: true,
    },
    {
      id: "google",
      label: "Google",
      description: "Optional Google sign-in when OAuth keys are configured.",
      enabled: Boolean(
        process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
      ),
    },
  ];

  const accountPreferencesDetail = userId
    ? await getAccountHostPreferencesDetail(userId)
    : null;

  async function signOutAction() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <SettingsShell
      email={user?.email ?? session?.user?.email ?? ""}
      name={user?.name ?? session?.user?.name ?? ""}
      emailVerified={Boolean(user?.emailVerified)}
      accountCreatedAt={user?.createdAt?.toISOString() ?? null}
      twoFactorEnabled={Boolean(user?.twoFactorEnabled)}
      hasPassword={Boolean(user?.passwordHash)}
      username={user?.username ?? ""}
      authMethods={authMethods}
      whatsappStatus={whatsappOpsStatus()}
      deletionImpact={deletionImpact}
      accountPreferences={accountPreferencesDetail?.preferences ?? null}
      accountHasTheme={Boolean(accountPreferencesDetail?.hasTheme)}
      signOutAction={signOutAction}
    />
  );
}
